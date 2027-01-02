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
import { planForOne } from '@intake/planForOne'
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
    // Several stretches: a value line each.
    const start = RETIRED.startCalendarYear
    const several = row({ ...RETIRED, rothConversion: { stretches: [{ annualAmountReal: 30_000, startYearOffset: 1, years: 2 }, { line: 'bracket-22', startYearOffset: 5, years: 2 }] } }, 'roth-conversion')
    expect(several.lines).toEqual([copy.settingsRothPlansLine])
    expect([plan.door, several.door]).toMatchObject([{ label: copy.leverRothDoorEditCta }, { label: copy.leverRothDoorEditSeveralCta }])
    expect(several.values).toEqual([slots.rothPlanEcho('30,000', start + 1, false, 2), slots.rothStretchEchoLine(copy.conversionLineBracket22, start + 5, start + 6, null)])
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
    const several = { stretches: [plan, { ...plan, startYearOffset: 8 }] }
    expect(row({ ...d, rothConversion: several }, 'roth-conversion').lines).toEqual([copy.settingsRothPlansInheritedOnly])
    expect(row({ ...steer, rothConversion: several }, 'roth-conversion').lines).toEqual([copy.settingsRothPlansNoPretax])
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
    // Premiums entered as taken before tax: the line that says B9 taxes them gives way to the one that says it doesn't.
    const premiums = { kind: 'entered', amountReal: 94_800, entryPeriod: 'month', stateTaxReading: 'unpriced', premiumsReal: 10_800 } as const
    const says = (w: ScenarioDraft['workingYearCost']) =>
      row({ ...SAVED, workingYearCost: w }, 'working-year-tax').lines.filter((l) => l === copy.assumptionWorkingYearCheckPreTaxBenefits || l === copy.assumptionWorkingYearCheckPreTaxBenefitsEntered)
    expect(says(premiums)).toEqual([copy.assumptionWorkingYearCheckPreTaxBenefits])
    expect(says({ ...premiums, pretaxPremiumsByPerson: [6_000, 0] })).toEqual([copy.assumptionWorkingYearCheckPreTaxBenefitsEntered])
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

  it('a first stop entered for this year keeps the saved answer on its row, with no door to a question the drawer can’t ask', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.stopscouple, workingYearLeftOver: { kind: 'saved', quotedReal: 12_000 } }
    const thisYear = { ...d, people: [{ ...d.people[0], plannedStop: { year: d.startCalendarYear, month: 7 } }, d.people[1]] } as ScenarioDraft
    expect(row(d, 'working-year-left-over').door).toBeDefined()
    expect(row(thisYear, 'working-year-left-over').door).toBeUndefined()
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
    const waits = /^(Until you (update|confirm or change) “Expenses while you work”|“Expenses while you work” needs an update)/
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

  it('the discount rules row: gone where everyone under 65 has another plan, kept where one of them is on COBRA', () => {
    const cobra = DEV_SEEDS.healthcobra
    const nobody: ScenarioDraft = { ...cobra, health: { ...cobra.health, preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 700 }, cobra.health.preMedicareCoverByPerson![1]!] } }
    const seats = (d: ScenarioDraft) => rowsOf(d, false, d).health.map((r) => r.seat)
    expect(seats(nobody)).toEqual(['medicare-extras'])
    expect(seats(cobra)).toEqual(['subsidy-regime', 'medicare-extras'])
    expect(row(cobra, 'subsidy-regime').door).toMatchObject({ kind: 'tray', lever: 'aca-subsidy' })
    expect(seats(RETIRED), 'a plan with nobody under 65 keeps the row it had').toContain('subsidy-regime')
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

  it('the market row opens his own rates, and says which figures are his', () => {
    expect(row(SAVED, 'market').door).toEqual({ kind: 'drawer', target: { kind: 'own-rates' }, label: copy.settingsOwnRatesDoor })
    const his = row({ ...RETIRED, ownRates: { stockPct: 7, inflationPct: 2.5 } }, 'market')
    expect(his.door).toMatchObject({ label: copy.settingsOwnRatesChangeDoor })
    // (1.07 / 1.025) - 1 = 4.39%.
    expect(his.values[0]).toContain('4.4% a year')
    expect(his.values[3]).toBe(slots.assumptionMarketInflationOwn('2.5%'))
    expect(his.lines).toContain('Your answer uses your own figures for stock growth and inflation, not B9’s.')
    expect(his.lines, 'the bond figure is still B9’s').toContain(slots.assumptionMarketProvenanceOne('bond'))
    // (1.0297 / 1.03) - 1 is a hair under 0.
    expect(row({ ...RETIRED, ownRates: { bondPct: 2.97 } }, 'market').values[1]).toMatch(/^Bonds: 0% a year/)
    expect(row({ ...RETIRED, ownRates: { stockPct: 7, bondPct: 4 } }, 'market').lines).not.toContain(copy.assumptionMarketProvenance)
  })

  it('the market row says each average before and after what investing costs, and that a blank takes nothing off', () => {
    const blank = row(RETIRED, 'market')
    expect(blank.values.at(-1)).toBe('Your fund and adviser costs: not entered, so B9 takes nothing off. If you pay any, your answer can look better than it really is.')
    expect(blank.values[0]).not.toContain('your costs')
    // 1.05 x 0.9996 = 1.04958 and 1.01 x 0.9996 = 1.009596: a cost this small still shows.
    const held = row({ ...RETIRED, investingCostPct: 0.04 }, 'market')
    expect(held.values[0]).toMatch(/^Stocks: 5% a year on average, after inflation\. That is 4\.96% after your costs\./)
    expect(held.values[1]).toMatch(/^Bonds: 1% a year on average, after inflation\. That is 0\.96% after your costs\./)
    expect(held.values.at(-1)).toBe('Your fund and adviser costs: 0.04% a year. B9 takes this off stock and bond growth, not off cash.')
    expect(held.door, 'the button names the one figure that is his, and opens at it').toMatchObject({ target: { kind: 'own-rates', section: 'costs' }, label: copy.settingsOwnCostsChangeDoor })
    expect(row({ ...RETIRED, investingCostPct: 0.04, ownRates: { stockPct: 7 } }, 'market').door).toMatchObject({ target: { kind: 'own-rates' }, label: copy.settingsOwnRatesChangeDoor })
    expect(held.lines, 'B9’s own averages, so its source stays').toContain(copy.assumptionMarketProvenance)
    // 1.01 x 0.99 = 0.9999.
    expect(row({ ...RETIRED, investingCostPct: 1 }, 'market').values[1]).toContain('That is a loss of 0.01% after your costs.')
    expect(row({ ...RETIRED, investingCostPct: 0 }, 'market').values.at(-1)).toBe('Your fund and adviser costs: 0% a year.')
  })

  it('what B9 assumes of an IRA deposit is said only while one still waits for its answer', () => {
    const line = copy.assumptionWorkingYearCheckIraDeduction
    const ira = (more: object) => ({ ...DEV_SEEDS.date, enteredAccounts: [...DEV_SEEDS.date.enteredAccounts, { id: 'i', ownerIndex: 0, kind: 'traditional-ira', ticker: 'VTI', valueToday: 0, annualContribution: 5_000, ...more }] }) as typeof DEV_SEEDS.date
    const said = (d: typeof DEV_SEEDS.date) => row(d, 'working-year-tax').lines.includes(line)
    expect([DEV_SEEDS.date, ira({}), ira({ depositDeducted: true }), ira({ depositDeducted: false }), ira({ annualContribution: 0 })].map(said)).toEqual([false, true, false, false, false])
  })

  it('the lifespans row says someone can pass before 65 only where someone living is under 65, and says it to one person as “you”', () => {
    const couple = DEV_SEEDS.date as ScenarioDraft
    const aged = (...ages: number[]) => ({ ...couple, people: couple.people.map((p, i) => ({ ...p, currentAge: ages[i]!, birthYear: couple.startCalendarYear - ages[i]! })) }) as unknown as ScenarioDraft
    /** What the row says after its first line. `lateIndex`: the one marked as passed. */
    const said = (d: ScenarioDraft, lateIndex?: 0 | 1) => {
      const shown = lateIndex === undefined ? d : planForOne({ ...d, passed: { personIndex: lateIndex, year: d.startCalendarYear - 1, started: false } })
      return row(shown as typeof DEV_SEEDS.date, 'longevity').lines.slice(1)
    }
    expect([said(aged(58, 60)), said(aged(58, 70)), said(aged(65, 70))]).toEqual([['In some futures, one of you passes before 65.'], ['In some futures, one of you passes before 65.'], []])
    expect([said(aged(58, 70), 1), said(aged(58, 70), 0)], 'the late one’s own age never counts').toEqual([['In some futures, you pass before 65.'], []])
  })

  it('disclosures carry no door: they are how the plan is figured, not a choice', () => {
    for (const seat of ['longevity', 'survivor-ss', 'outlive-order', 'conversion-tax', 'working-year-tax'] as const) {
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
    const item = 'Savings can also add taxable income: a conversion, a required or set withdrawal, interest, dividends, or money drawn for Medicare.'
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
    expect(seat(G_SEED, 'spending-rule-floor-ceiling').name).toBe('Floor and Ceiling, the other spending style: how B9 works it out')
    expect(seat(G_SEED, 'spending-rule-guardrails').name).toBe('Guardrails: how B9 works it out')
    expect(seat(FC_SEED, 'spending-rule-guardrails').name).toBe('Guardrails, the other spending style: how B9 works it out')
    for (const d of [RETIRED, SAVED]) expect(allRows(d).some((r) => r.seat.startsWith('spending-rule'))).toBe(false)
    expect(rowsOf(unstyled(G_SEED))).toEqual(
      Object.fromEntries(Object.entries(rowsOf(G_SEED)).map(([t, rows]) => [t, rows.filter((r) => !r.seat.startsWith('spending-rule'))])),
    )
  })

  it('row 1: the rule, the hold figure on a one-figure plan in the drawer’s period, the Retirement expenses door (none read-only); its settings echo the draft', () => {
    expect(seat(G_SEED, 'spending-rule').values).toEqual(['Guardrails'])
    expect(seat(FC_SEED, 'spending-rule').values).toEqual(['Floor and Ceiling', 'Can’t be cut: $3,900 a month'])
    const { holdFigureReal: _h, ...noHold } = FC_SEED
    expect(seat(noHold as ScenarioDraft, 'spending-rule').values[1]).toBe('You haven’t entered how much can’t be cut, so B9 can’t work out this style yet')
    expect(seat(G_SEED, 'spending-rule').door).toEqual({ kind: 'drawer', target: { kind: 'living' }, label: 'Change it in Retirement expenses' })
    expect(settingsRows(G_SEED, true, anchorOf(G_SEED), G_SEED).methodology.find((r) => r.seat === 'spending-rule')!.door).toBeUndefined()
    const own = seat(gWith({ cutBeforeAge: 78, raiseBeforeAge: 83, cutSize: 0.12, raiseSize: 0.05, cutTriggerShare: 0.25, raiseTriggerShare: 0.15 }), 'spending-rule').lines.map(lineText)
    // U10's second read (A-W1 fork (a)): the start worked out, so each trigger in the household's terms while the spending
    // share is at 100% (1 − 1 ÷ 1.25 = 20% behind, exact; 1 ÷ 0.85 − 1 = 17.6%, about 18% ahead); the seed's budget is
    // level ($59,600 of lines, $41,600 essential, $18,000 extra), so the cut in dollars: 12% of $59,600 is $7,152 (hand
    // arithmetic), and the raise on the same basis (U10's small read, L-W2): 5% of $59,600 is $2,980. No share of this year
    // handed down, so the raise's level test keeps its percent.
    expect(own).toContain(
      'Your cut: Guardrails can lower your spending by 12% each year the spending share is over 25% higher than the savings share. Before Guardrails first changes your spending, a cut needs savings more than 20% behind a steady market. A cut can come only before Alex turns 78. On your full $59,600 a year of lines while you are both living, a cut is $7,152 a year.',
    )
    expect(own).toContain(
      'Your raise: Guardrails can lift your spending by 5% each year the spending share is over 15% lower than the savings share. Before Guardrails first changes your spending, a raise needs savings more than about 18% ahead of a steady market. A raise also needs you to draw a smaller share of your savings: 15% below where it started. A raise can come only before Alex turns 83. On your full $59,600 a year of lines while you are both living, a raise is $2,980 a year.',
    )
    // A cut bigger than the extras stops at them: 40% of $59,600 is $23,840, over the $18,000 of extras.
    expect(seat(gWith({ cutSize: 0.4 }), 'spending-rule').lines.map(lineText).join(' ')).toContain(
      'On your full $59,600 a year of lines while you are both living, a cut would be $23,840 a year. Your extras are only $18,000, so the first cut stops there.',
    )
    // On a one-figure plan the limits in dollars too (U10's walk, A-W5): $78,000 a year by the month, no medical, so 90% and
    // 130% of $6,500 a month (hand arithmetic), while both are living; the $3,900 hold sits under the lower one.
    expect(seat({ ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.1, upperShare: 0.3 } } as ScenarioDraft, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: your spending can go 10% below your plan for the year, or 30% above it. That’s $5,850 to $8,450 a month while you are both living. The $3,900 that can’t be cut is less than the lower limit, so the limit stops a cut first.',
    )
  })

  // The record's measured figures, one to a paragraph and rounded to a whole number of 100 (b9-156): 58.91, 6.64 (and 7.10,
  // 7.20), 4.38, 2.90, 2.05 (and 1.65), 11.60 and 77.77. Row 1 carries none of them outside 1.9.
  const MEASURED = ['59 of 100', '7 of 100', '4 of 100', '3 of 100', '2 of 100', '12 of 100', '78 of 100']
  it('row 1 carries none of the record’s measured figures outside the steady market’s line (1.9); every measured figure prints, rounded from the record', () => {
    for (const d of [G_SEED, FC_SEED, WORKING_G]) {
      const own = seat(d, 'spending-rule').lines.map(lineText).filter((l) => !l.startsWith('At 60% stocks, the steady market grows')).join(' ')
      for (const m of MEASURED) expect(own, m).not.toContain(m)
    }
    const all = text(G_SEED)
    for (const m of MEASURED) expect(all, m).toContain(m)
  })

  // U10's second read, row 4 (`m4-tilt`, the rule as built at 0c44ab27c): the yardstick's tilt, with no claim the table
  // refutes on any test plan. Typed by hand, each rule's own figures.
  it('the yardstick’s tilt (row 4): no “raise side of the check”, the mechanism, then what the lower yardstick does, by the plan’s own rule’s measured figures', () => {
    const head = 'At 60% stocks, the steady market grows about 0.4% a year slower than the middle future.'
    expect(slots.settingsSpendRuleSteady('guardrails')).toBe(
      `${head} So Guardrails can cut a little less often, and your money can run out in more futures. On B9’s test plans, that was up to about 8 of 100 futures.`,
    )
    expect(slots.settingsSpendRuleSteady('floor-and-ceiling')).toBe(
      `${head} So Floor and Ceiling can cut a little less often, and your money can run out in more futures. On B9’s test plans, that was up to about 4 of 100 futures.`,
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
  // Two rows left the page (b9-156): R5h, a market drop under a style, which Stress Test's own table shows in its cuts,
  // and R5j, a skip and a cut both due, worth under 1 of 100. Each stays in the record.
  it('every other R5 row has its line (R5a to R5t), R6, R7 and R9, R23', () => {
    const g = text(G_SEED)
    const table: [string, string][] = [
      ['R5a', slots.settingsSpendRuleStarts(false)],
      ['R5b', copy.settingsSpendRuleStartShare],
      ['R5c', slots.settingsSpendRuleSkipOn()],
      ['R5d', copy.settingsSpendRuleDrawCounts],
      ['R5e', copy.settingsSpendRuleGuardrailsByYear],
      ['R5e', copy.settingsSpendRuleLevelLimitsM],
      ['R5f', slots.settingsSpendRuleRestart(true)],
      ['R5f', copy.settingsSpendRuleRestartDiffers],
      ['R5g', slots.settingsSpendRuleAgesPass('Alex’s', 'Sam', 'Sam’s')],
      ['R5i', copy.settingsSpendRuleLoss],
      ['R5k', copy.settingsSpendRuleNoRestart],
      ['R5m', slots.settingsSpendRuleRepeat()],
      ['R5n R5s R5t', copy.settingsSpendRuleCovered],
      ['R5o', slots.settingsSpendRuleEnds('guardrails', true)],
      ['R5p', slots.settingsSpendRuleCheck()],
      ['R5p', copy.settingsSpendRuleLaterYears],
      ['R5p', copy.settingsSpendRuleIncome],
      ['R5p', copy.settingsSpendRuleBetweenLimits],
      ['R5q', slots.settingsSpendRuleTypedShare()],
      ['R6', slots.settingsSpendRuleLivingOnly(false)],
      ['R5l R7 R9', slots.settingsSpendRuleNeverAsksBudget('Guardrails', true, '41,600', true)],
      ['R23', slots.settingsSpendRuleShown('Guardrails', false)],
    ]
    for (const [id, line] of table) expect(g.split('\n'), id).toContain(line)
  })

  it('where the style shows (S24): the main answer and the rings read it, and every page that does not says so, on either route, the working words naming the date', () => {
    const scope = (d: ScenarioDraft) => seat(d, 'spending-rule').lines.map(lineText)[0]
    const READ = (rule: string) =>
      `Your answer and the rings use ${rule}, with the count without it beside them. Any answer or page that doesn’t use ${rule} says so.`
    expect(scope(G_SEED)).toBe(READ('Guardrails'))
    expect(scope(FC_SEED)).toBe(READ('Floor and Ceiling'))
    expect(scope(WORKING_G)).toBe(
      'Your answer and the rings use Guardrails, with the date without it beside your date. Any answer or page that doesn’t use Guardrails says so.',
    )
  })

  it('the order and the split: each measured paragraph follows its reading at once; 2.6 is one entry; row 3 in its stated order', () => {
    const g = seat(G_SEED, 'spending-rule-guardrails').lines.map(lineText)
    const after = (reading: string, m: string) => expect(g[g.indexOf(reading) + 1], m.slice(0, 40)).toBe(m)
    after(copy.settingsSpendRuleGuardrailsByYear, copy.settingsSpendRuleGuardrailsByYearM)
    after(copy.settingsSpendRuleLaterYears, copy.settingsSpendRuleLaterYearsM)
    after(copy.settingsSpendRuleStartShare, copy.settingsSpendRuleStartShareM)
    after(copy.settingsSpendRuleDrawCounts, copy.settingsSpendRuleDrawCountsM)
    after(copy.settingsSpendRuleLoss, copy.settingsSpendRuleLossM)
    // The restart, then what it changes ("So later cuts…"), then its measure.
    after(slots.settingsSpendRuleRestart(true), copy.settingsSpendRuleRestartDiffers)
    after(copy.settingsSpendRuleRestartDiffers, copy.settingsSpendRuleRestartM)
    // The ages' measure closes the row, with the restart's: what else changes once one of you is on your own.
    after(copy.settingsSpendRuleRestartM, slots.settingsSpendRuleAgesCoupleM('Alex’s'))
    for (const l of g.filter((x) => /^(The other way, measured:|Measured:)/.test(x))) expect(g.indexOf(l)).toBeGreaterThan(0)
    expect(g.filter((l) => l.startsWith('In some years, your income is more than')).length).toBe(1)
    const f = seat(FC_SEED, 'spending-rule-floor-ceiling').lines.map(lineText)
    expect(f.slice(1, 3)).toEqual([copy.settingsSpendRuleLevelLimitsM, copy.settingsSpendRuleBetweenLimits])
    // On a Guardrails plan row 3 opens with what Floor and Ceiling does (3.1); on a Floor and Ceiling plan row 2 with
    // what Guardrails does, at its defaults (2.1).
    expect(seat(G_SEED, 'spending-rule-floor-ceiling').lines.map(lineText)[0]).toBe(copy.settingsSpendRuleFloorCeilingDoes)
    expect(seat(FC_SEED, 'spending-rule-guardrails').lines.map(lineText).slice(0, 3)).toEqual([
      slots.settingsSpendRuleGuardrailsDoes(),
      'At its starting settings, a cut is 10%, when the spending share is over 20% higher than the savings share. A raise is 10%, when the spending share is over 20% lower. A raise also needs you to draw a share of your savings 20% below where it started. A cut can come only before age 80, and a raise only before age 80. After a year with no investment gain, Guardrails skips the next raise for inflation.',
      'Those ages are Alex’s, or Sam’s once Sam is on their own.',
    ])
    expect(seat(FC_SEED, 'spending-rule-floor-ceiling').lines.map(lineText)[0]).toBe(slots.settingsSpendRuleLimitsEach('85', '120', false, 'couple'))
  })

  it('one figure against a budget: 1.4 to 1.6, 3.2’s added sentence, 3.6', () => {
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
      'With Guardrails, a cut never takes your spending below the part that can’t be cut. Once one of you is on your own, that part drops to 75%, with the rest of your spending. You haven’t entered your medical costs, so they drop too. Enter them in Retirement expenses, and B9 keeps them at the full amount. Your money can still run out.',
    )
    expect(text({ ...WORKING_G, health: { ...WORKING_G.health, oopMedicalAnnual: 4_000 } } as ScenarioDraft)).toContain(
      'With Guardrails, a cut never takes your spending below the part that can’t be cut. Once one of you is on your own, that part drops to 75%, with the rest of your spending. B9 keeps the medical costs you entered at the full amount. Your money can still run out.',
    )
    // A level budget names its essential lines in dollars (A-W1 fork (a)) and which lines step down (A-W6); one whose
    // lines vary by year keeps "as your plan sets them for each year".
    expect(budget).toContain(
      'With Guardrails, a cut never takes your spending below your Essential lines, $41,600 a year. Once one of you is on your own, that limit drops. Your Essential Housing, Utilities and Other lines stay the same. Your money can still run out.',
    )
    const ramped = { ...G_SEED, budget: G_SEED.budget!.map((l, i) => (i === 0 ? { ...l, endYear: 20 } : l)) } as ScenarioDraft
    expect(text(ramped)).toContain(
      'With Guardrails, a cut never takes your spending below your Essential lines for that year. Once one of you is on your own, that limit drops. Your Essential Housing, Utilities and Other lines stay the same. Your money can still run out.',
    )
    expect(text(ramped), 'a budget whose lines vary by year: no cut in dollars').not.toContain('On your full $')
    // Every essential line held whole once one of you is alone (Housing, Utilities and Other only): no step-down sentence.
    const sticky = { ...G_SEED, budget: G_SEED.budget!.map((l) => (l.tier === 'essentials' ? { ...l, category: 'housing' as const } : l)) } as ScenarioDraft
    expect(text(sticky)).not.toContain('that limit drops')
    expect(one).toContain('With one spending figure, yours changes only once one of you is on your own.')
    expect(budget).not.toContain('You entered one spending figure')
    expect(text(FC_SEED)).toContain(
      'When one of you is on your own, the lower limit is 85% of your plan’s spending that year. That is about 64% of your spending together. On the costs that drop, one of you spends 75% of what the two of you spend. That 75% is B9’s starting figure, and you can change it in Retirement expenses.',
    )
    expect(budget).toContain('When one of you is on your own, the lower limit is 85% of your plan’s spending that year. How that compares with your spending together depends on which lines drop.')
    expect(budget, '3.6’s last sentence absent on a Guardrails plan').not.toContain('Probability shows your own figures.')
    const fcBudget = { ...G_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } as ScenarioDraft
    expect(text(fcBudget), 'on a Floor and Ceiling plan with a budget').toContain('depends on which lines drop. Probability shows your own figures.')
  })

  it('the hold answered against not answered (1.6); a non-default survivor share (1.6, 3.6)', () => {
    const { holdFigureReal: _h, ...rest } = FC_SEED
    expect(text(rest as ScenarioDraft)).toContain(
      'You haven’t entered how much of your spending can’t be cut. So B9 can’t work out the count with Floor and Ceiling yet. Enter it in Retirement expenses. A cut never takes your spending below that part. Your money can still run out.',
    )
    const ratio = { ...FC_SEED, survivorSpendingRatio: 0.8 } as ScenarioDraft
    expect(text(ratio)).toContain('that part drops to 80%, with the rest of your spending. You haven’t entered your medical costs, so they drop too.')
    expect(text({ ...ratio, health: { ...ratio.health, oopMedicalAnnual: 0 } } as ScenarioDraft), 'a card at $0 is not blank').toContain('that part drops to 80%, with the rest of your spending. B9 keeps the medical costs you entered at the full amount.')
    expect(text(ratio)).toContain('That is about 68% of your spending together. On the costs that drop, one of you spends 80% of what the two of you spend. That 80% is your plan’s figure, and you can change it in Retirement expenses.')
  })

  it('a couple against one person: 1.6’s step down, 1.3’s ages line, 2.16m to 2.18, 3.2, 3.6, 3.7', () => {
    const couple = text(WORKING_G)
    const one = text(onePerson(WORKING_G))
    expect(couple).toContain('Once one of you is on your own, that part drops to 75%')
    expect(one).not.toContain('Once one of you is on your own')
    expect(couple).toContain('Those ages are Alex’s, or Sam’s once Sam is on their own.')
    expect(one).not.toContain('Those ages are')
    for (const l of [slots.settingsSpendRuleAgesCoupleM('Alex’s'), slots.settingsSpendRuleRestart(true), copy.settingsSpendRuleRestartDiffers, copy.settingsSpendRuleRestartM, copy.settingsSpendRuleNoRestart]) {
      expect(couple, l.slice(0, 30)).toContain(l)
      expect(one, l.slice(0, 30)).not.toContain(l)
    }
    expect(couple).toContain('The other way, measured: judging cuts and raises by Alex’s age throughout. The money lasted in fewer futures, by up to about 7 of 100.')
    expect(one).toContain('The two ways differ only when your plan’s spending changes by year. Yours doesn’t, because you entered one spending figure.')
    expect(one).not.toContain('When one of you is on your own, the lower limit is')
    expect(one).toContain('A cut can come only before Alex turns 80.')
  })

  it('still working against retired (1.1b, 1.3’s calculated start, 1.7); a typed starting share; a cut or a raise of 0; the skip off', () => {
    expect(text(WORKING_G)).toContain('An earlier date with Guardrails than without it is not free')
    expect(text(G_SEED)).toContain('A higher count with Guardrails than without it is not free')
    expect(text(WORKING_G)).toContain(copy.settingsSpendRuleStartWorking)
    expect(text(G_SEED)).toContain(slots.settingsSpendRuleStartRetired(null))
    // This year's own share beside the worked-out start where the shell's run hands it (A-W1), as the typed form prints it.
    const now = settingsRows(G_SEED, false, anchorOf(G_SEED), G_SEED, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!
    expect(now.lines.map(lineText)).toContain(
      'Guardrails starts from the share of your savings you draw in your plan’s first year. This year your plan draws about 4.2%.',
    )
    // Opened in a later year: the first year's share is that year's by name, in the start line and in a typed start's trigger.
    const aged = (d: typeof G_SEED) =>
      settingsRows(d, false, { startCalendarYear: d.startCalendarYear, yearsSincePlanBuilt: 1 }, d, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!.lines.map(lineText).join(' ')
    expect(aged(G_SEED)).toContain(`In ${G_SEED.startCalendarYear}, your plan draws about 4.2%.`)
    const typed = { ...G_SEED, spendingStyle: { ...G_SEED.spendingStyle, startingRate: 0.06 } } as typeof G_SEED
    expect(aged(typed)).toContain(`while your plan draws about 4.2% in ${G_SEED.startCalendarYear}.`)
    expect(aged(typed)).toContain(`because your plan draws about 4.2% in ${G_SEED.startCalendarYear}.`)
    expect(aged(typed)).not.toContain('this year')
    // A cost one event brings this year is left out, and Settings says which: a sale that owes tax, a payoff.
    const year = G_SEED.startCalendarYear
    const home = { soldForReal: 1_000_000, amountReal: 250_000, paidDollars: 200_000, mainHome: true }
    const HEAD = 'Guardrails starts from the share of your savings you draw in your plan’s first year.'
    const SALE = `${HEAD} It leaves out what your home’s sale does to that year’s bills.`
    const sold = (y: number, soldForReal = 1_000_000): ScenarioDraft => ({ ...G_SEED, oneTimeInflows: [{ id: 'home', kind: 'homeSale', name: 'Home', year: y, ...home, soldForReal }] })
    expect(text(sold(year))).toContain(SALE)
    expect(text(sold(year + 1))).not.toContain(`${HEAD} It leaves out`)
    // Sold for 600,000: the 400,000 of gain is under what a couple leaves out, so the year's share is where the rule starts.
    expect(text(sold(year, 600_000))).not.toContain(`${HEAD} It leaves out`)
    expect(text({ ...G_SEED, loans: DEV_SEEDS.mortgage.loans!.map((l) => ({ ...l, payoffYear: year })) })).toContain(`${HEAD} It leaves out any loan you pay off early that year.`)
    expect(text({ ...G_SEED, loans: DEV_SEEDS.mortgage.loans! })).not.toContain(`${HEAD} It leaves out`)
    const typedSale = text({ ...sold(year), spendingStyle: { ...G_SEED.spendingStyle!, startingRate: 0.1 } as ScenarioDraft['spendingStyle'] })
    expect(typedSale).toContain('If you enter less, cuts come sooner, in any market. When B9 compares the two, it leaves out one-time costs.')
    // Once in the row: the cut's and the raise's lines leave it to the start's.
    expect(typedSale).toContain('and sooner if it draws more.')
    expect(typedSale.split('When B9 compares the two, it leaves out one-time costs.')).toHaveLength(2)
    // ...and the raise's level test with its two ends (A-W5): 0.8 × 4.19674% = 3.357%, about 3.4%.
    expect(now.lines.map(lineText).join(' ')).toContain('a smaller share of your savings: under about 3.4%, if it starts at about 4.2%.')
    expect(text(WORKING_G)).toContain(slots.settingsSpendRuleStarts(true))
    expect(text(G_SEED)).toContain(slots.settingsSpendRuleStarts(false))
    expect(text(gWith({ startingRate: 0.045 }))).toContain(
      'Guardrails starts from the share you entered: 4.5%. If you enter more than your plan draws, cuts come later and raises come sooner. Your money can then run out in more futures. If you enter less, cuts come sooner, in any market. A share far from what your plan draws can bring a cut or a raise in the first year.',
    )
    const zero = text(gWith({ cutSize: 0, raiseSize: 0 }))
    expect(zero).toContain('Your Guardrails makes no cut.')
    expect(zero).toContain('Your Guardrails makes no raise.')
    const off = text(gWith({ skipInflationAfterLoss: false }))
    expect(off).toContain(
      'Your Guardrails never skips a raise for inflation, so your spending stays higher later. On 17 of B9’s 20 test plans, the money lasted in fewer futures that way, and on none in more.',
    )
    expect(off).not.toContain('though Guardrails can still skip a raise for inflation')
    expect(text(G_SEED)).toContain('Your spending then keeps its last share of your plan, though Guardrails can still skip a raise for inflation.')
  })

  it('Floor and Ceiling with other shares: 3.2 prints them', () => {
    const fc = (lowerShare: number, upperShare: number) => ({ ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare, upperShare } }) as ScenarioDraft
    expect(text(fc(0.1, 0.3))).toContain('Each year, Floor and Ceiling keeps your spending between 90% and 130% of what your plan sets for that year.')
  })

  it('the fold: both reading rows closed (U10’s walk, A-L1), the other rule’s with its always-shown sentence; row 1 never folded', () => {
    const NOTE_FC = 'Your plan doesn’t use Floor and Ceiling. Open this if you try it as a what-if.'
    const NOTE_G = 'Your plan doesn’t use Guardrails. Open this if you try it as a what-if.'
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
    const OPENS = /^(The other way, measured:|Measured:)/
    for (const d of [G_SEED, FC_SEED, WORKING_G, onePerson(G_SEED)]) {
      for (const r of rowsFor(d)) {
        for (const l of r.lines) {
          const tone = typeof l === 'string' ? 'plain' : l.tone
          expect(tone === 'measured', `${r.seat}: “${lineText(l).slice(0, 50)}”`).toBe(OPENS.test(lineText(l)))
        }
      }
    }
    // Not vacuous: the Guardrails row of a couple carries eight measured paragraphs, row 3 one.
    expect(seat(G_SEED, 'spending-rule-guardrails').lines.filter((l) => typeof l !== 'string')).toHaveLength(8)
    expect(seat(G_SEED, 'spending-rule-floor-ceiling').lines.filter((l) => typeof l !== 'string')).toHaveLength(1)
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
        at((l) => l.startsWith('Your answer and the rings use'), 'scope'),
        at((l) => l.includes('is not free'), 'not free'),
        at((l) => l.startsWith('What it does'), 'what it does'),
        // What "a steady market" means, right after its first use (U10's second read, A-W2 (1)).
        at((l) => l === copy.spendStyleSteady, 'the steady market defined'),
        at((l) => l.startsWith('Your cut') || l.startsWith('Your limits') || l.startsWith('Your Guardrails makes no cut'), 'the plan’s own settings'),
        at((l) => l.endsWith('Your money can still run out.'), 'a future can still run out'),
        at((l) => l.startsWith('Cuts and raises stop in a future'), 'the as-entered stop'),
        at((l) => l.includes('It never changes loans on Net Worth'), 'living spending only'),
        at((l) => l === slots.settingsSpendRuleSteady(d.spendingStyle!.style), 'the steady market'),
        at((l) => l === copy.settingsSpendRuleLegend, 'the legend'),
      ]
      expect(order, 'the order a reader meets').toEqual([...order].sort((a, b) => a - b))
    }
    // Every stop is said (A-H4): the ages on the repeat line, the as-entered run-out year on 1.8's, by style.
    expect(text(G_SEED)).toContain('Past those ages no new ones come, but the ones already made stay.')
    expect(text(G_SEED)).toContain('They also stop from the year it would have run out without them, even if you still have money.')
    expect(text(FC_SEED)).toContain('They also stop after the year it would have run out without them, even if you still have money.')
  })

  it('a typed starting share beside the plan’s own first-year share (measured ruling 2), only where one exists; Floor and Ceiling’s limits in dollars name a hold that sits above the lower one (A-W5)', () => {
    const typed = gWith({ startingRate: 0.05 })
    const withNow = settingsRows(typed, false, anchorOf(typed), typed, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!
    expect(withNow.lines.map(lineText)).toContain(
      'Guardrails starts from the share you entered: 5%, while your plan draws about 4.2% this year. If you enter more than your plan draws, cuts come later and raises come sooner. Your money can then run out in more futures. If you enter less, cuts come sooner, in any market. At 5%, the first year’s check makes no cut or raise. That takes a share under about 3.5% for a cut, or over about 5.25% for a raise.',
    )
    // A plan that counts a long-term care cost (b9-165's care-first-check): each future charges care in its own last
    // years, so the first year's draw, and the typed share's first check, are the steady market's alone.
    const cared: ScenarioDraft = { ...typed, longTermCareByPerson: [{ kind: 'home', yearlyCost: 80_080, years: 2 }, { kind: 'none' }] }
    const caredText = settingsRows(cared, false, anchorOf(cared), cared, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!.lines.map(lineText).join(' ')
    expect(caredText).toContain('Guardrails starts from the share you entered: 5%, while your plan draws about 4.2% this year in the steady market. If you enter more')
    expect(caredText).toContain(
      'At 5%, in the steady market, the first year’s check makes no cut or raise. That takes a share under about 3.5% for a cut, or over about 5.25% for a raise. Long-term care can start in a different year in each future, so the first year’s check can differ.',
    )
    expect(caredText, 'the cut line and the raise line read the steady row too').toContain(' Those are the steady market’s figures. Long-term care can start in a different year in each future, so they can differ. A cut can come only before')
    const calculated: ScenarioDraft = { ...gWith({}), longTermCareByPerson: cared.longTermCareByPerson }
    expect(settingsRows(calculated, false, anchorOf(calculated), calculated, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!.lines.map(lineText).join(' ')).toContain(
      'In the steady market, your plan draws about 4.2% this year. In a future where long-term care starts this year, your plan draws more.',
    )
    expect(withNow.lines.map(lineText).join(' '), 'no care cost: no steady-market hedge').not.toContain('this year in the steady market')
    // U10's small read, L-H4: a typed start scales both share lines by 5 ÷ 4.19674 (the settle's anchor), so the box's 20%
    // never leads: 1.2 × 1.1914 = 1.43 times, savings at 1 ÷ 1.43 = 69.9% of the steady path's, about 30% behind;
    // 0.8 × 1.1914 = 0.95 times, savings at 104.9%, about 5% ahead (hand arithmetic).
    const typedLines = withNow.lines.map(lineText).join(' ')
    // Since U11's A4 the scaled multiple leads (its own test below has the whole sentences).
    expect(typedLines).toContain('lower your spending by 10% each year the spending share is more than about 1.43 times the savings share')
    expect(typedLines).toContain('lift your spending by 10% each year the spending share is less than about 0.95 times the savings share')
    // Before the shell's run hands this year's share down, the line's move in words, no figure.
    const noNow = seat(typed, 'spending-rule').lines.map(lineText).join(' ')
    expect(noNow).toContain(
      'lower your spending by 10% each year the spending share is over 20% higher than the savings share. You chose to start from 5%, which moves that trigger. A cut comes later if your plan draws less than that in its first year, and sooner if it draws more.',
    )
    // A-H6: the first check reads own ÷ typed. 4.19674% ÷ 1.2 = 3.497% and ÷ 0.8 = 5.246% (hand arithmetic); at 3% a cut
    // comes due (4.19674 ÷ 3 = 1.399, over 1.2), at 6% a raise (0.699, under 0.8, and 4.2% under 0.8 × 6% = 4.8%).
    const at = (rate: number) =>
      settingsRows(gWith({ startingRate: rate }), false, anchorOf(G_SEED), G_SEED, null, 0.0419674)
        .methodology.find((r) => r.seat === 'spending-rule')!
        .lines.map(lineText)
        .join(' ')
    expect(at(0.03)).toContain('At 3%, the first year’s check can make a cut, as any share under about 3.5% can.')
    expect(at(0.06)).toContain('At 6%, the first year’s check can make a raise, as any share over about 5.25% can.')
    // A typed start's level line is exact (A-W5): 0.8 × 5% = 4%.
    expect(withNow.lines.map(lineText).join(' ')).toContain('a smaller share of your savings: under 4%, if it starts at 5%.')
    // A move that cannot come in the first year (a cut of 0): the sentence names the raise alone (round 2's S2).
    expect(
      settingsRows(gWith({ startingRate: 0.05, cutSize: 0 }), false, anchorOf(G_SEED), G_SEED, null, 0.0419674)
        .methodology.find((r) => r.seat === 'spending-rule')!
        .lines.map(lineText)
        .join(' '),
    ).toContain('At 5%, the first year’s check makes no raise. That takes a share over about 5.25%.')
    // A plan still working has no one first-year share: the sentence is left out even where a figure is handed down.
    const working = { ...WORKING_G, spendingStyle: { ...WORKING_G.spendingStyle!, startingRate: 0.05 } } as ScenarioDraft
    const w = settingsRows(working, false, anchorOf(working), working, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!
    expect(w.lines.map(lineText).join(' ')).not.toContain('while your plan draws about')
    // Its first year with no one working can hold a one-time cost no page knows yet, so it always says how B9 compares.
    expect(w.lines.map(lineText).join(' ')).toContain('If you enter less, cuts come sooner, in any market. When B9 compares the two, it leaves out one-time costs.')
    // Still working, each future's own first-year share sets its own scale: the move in words (L-H4).
    expect(w.lines.map(lineText).join(' ')).toContain(
      'lift your spending by 10% each year the spending share is over 20% lower than the savings share. You chose to start from 5%, which moves that trigger. A raise comes sooner in futures that draw less than that in their first year with no one working. It comes later in the rest. A raise also needs',
    )
    // A hold of $70,000 a year ($5,833 a month) over the lower limit's $66,300 ($5,525 a month): the hold stops a cut first.
    const high = { ...FC_SEED, holdFigureReal: 70_000 } as ScenarioDraft
    expect(seat(high, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: your spending can go 15% below your plan for the year, or 20% above it. That’s $5,525 to $7,800 a month while you are both living. The part that can’t be cut, $5,833 a month, is more than the lower limit, so a cut stops there.',
    )
    // The seed's own $3,900 hold sits under the limit: the limit stops a cut (A-H3 (1)).
    expect(seat(FC_SEED, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: your spending can go 15% below your plan for the year, or 20% above it. That’s $5,525 to $7,800 a month while you are both living. The $3,900 that can’t be cut is less than the lower limit, so the limit stops a cut first.',
    )
    // A level budget (A-W1 fork (a)): on its lines, 85% and 120% of $59,600 (hand arithmetic), the essentials under it.
    const fcBudget = { ...G_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } as ScenarioDraft
    expect(seat(fcBudget, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: your spending can go 15% below your plan for the year, or 20% above it. That’s $50,660 to $71,520 a year on your $59,600 of lines while you are both living. Your Essential lines, $41,600 a year, are less than the lower limit, so the limit stops a cut first. B9 adds your $6,000 of medical costs.',
    )
    // A budget whose lines vary by year: no dollars.
    const fcRamped = { ...fcBudget, budget: G_SEED.budget!.map((l, i) => (i === 0 ? { ...l, startYear: 2 } : l)) } as ScenarioDraft
    expect(seat(fcRamped, 'spending-rule').lines.map(lineText)).toContain('Your limits: your spending can go 15% below your plan for the year, or 20% above it.')
    // A lower limit of 0 (chair row 2): no hold named, the limit is the plan's own spending. The zero line sits right after
    // the scope line, above "not free" (U10's small read, L-H3 fork (a)), naming its own 0%.
    const zero = seat({ ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0, upperShare: 0.2 } } as ScenarioDraft, 'spending-rule').lines.map(lineText)
    const limits = zero.findIndex((l) => l.startsWith('Your limits'))
    expect(zero[limits]).toBe('Your limits: your spending can go 0% below your plan for the year, or 20% above it. That’s $6,500 to $7,800 a month while you are both living.')
    expect(zero.slice(0, 3)).toEqual([
      slots.settingsSpendRuleShown('Floor and Ceiling', false),
      'Your lower limit is 0%, so Floor and Ceiling can only raise your spending. Your money never lasts longer than with “Keeps pace with inflation”, and it can run out sooner.',
      slots.settingsSpendRuleNotFree('Floor and Ceiling', false),
    ])
    expect(zero.filter((l) => l.includes('can only raise your spending'))).toHaveLength(1)
    expect(seat(FC_SEED, 'spending-rule').lines.map(lineText).join(' ')).not.toContain('can only raise your spending')
  })

  it('U10’s words rows on the seat (A-H1, A-W6 to A-W9): the folded line names what keeps a cut off, no pointer says “below” across rows', () => {
    expect(slots.settingsSpendRuleFolded('guardrails').endsWith('Only the part that can’t be cut keeps a cut off them.')).toBe(true)
    // Floor and Ceiling's: the higher of the hold and the lower limit keeps a cut off (A-H3 (2)), never the hold alone.
    expect(slots.settingsSpendRuleFolded('floor-and-ceiling').endsWith('Only the higher of the part that can’t be cut and your lower limit keeps a cut off them.')).toBe(true)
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

  // U11's part A, A2 (structure-idiom [1]): every SETTING prints at the box's own grain (`formatPercent`), and the
  // one-of-you share comes from the unrounded one. Hand arithmetic: 1 − 0.125 = 87.5%, 1 + 0.175 = 117.5%; 87.5% × 75% =
  // 65.6%, about 66%.
  it('A2: a Floor and Ceiling share saved at two decimals prints as saved', () => {
    const fc = { ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.125, upperShare: 0.175 } } as ScenarioDraft
    const all = text(fc)
    expect(all).toContain('Each year, Floor and Ceiling keeps your spending between 87.5% and 117.5% of what your plan sets for that year.')
    expect(all).toContain('When one of you is on your own, the lower limit is 87.5% of your plan’s spending that year. That is about 66% of your spending together. On the costs that drop, one of you spends 75% of what the two of you spend. That 75% is B9’s starting figure, and you can change it in Retirement expenses.')
    expect(all).toContain('Your limits: your spending can go 12.5% below your plan for the year, or 17.5% above it')
    expect(all, 'no setting rounded to a whole percent').not.toMatch(/\b(88|118)%/)
    // On a budget, 3.6's budget form reads the same share.
    const fcBudget = { ...G_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.125, upperShare: 0.175 } } as ScenarioDraft
    expect(text(fcBudget)).toContain('When one of you is on your own, the lower limit is 87.5% of your plan’s spending that year. How that compares')
  })

  // A3 (intake-settings [5], engine-wire [1]): 2.4 names both exceptions the engine header names (a typed start's
  // first year, whose scale is that year's own share; the year an inherited IRA leaves, which moves the steady path).
  it('A3: Methodology 2.4 says no planned step brings a cut in its own year but in the two years the engine names', () => {
    const g = seat(G_SEED, 'spending-rule-guardrails').lines.map(lineText)
    expect(g).toContain(
      'Guardrails checks your savings against a steady market, where RightCapital checks the share of them you draw. So a planned step, like Social Security starting or a loan ending, brings no cut in the year it happens. It can still let a raise through or stop one, because a raise’s second test uses that year’s dollars. The first year is an exception if you entered a starting share. So is a year an inherited IRA goes to someone else.',
    )
  })

  // A4 (intake-settings [3]): on a typed start whose scaled multiple differs from the box's, the lead clause is the test
  // the engine runs (the scaled multiple), never the box's "20% higher". 5 ÷ 4.19674 = 1.1914; 1.2 × 1.1914 = 1.43 and
  // 0.8 × 1.1914 = 0.95 (hand arithmetic, as above).
  it('A4: a typed start leads with the scaled multiple, the box’s trigger named after it', () => {
    const typed = gWith({ startingRate: 0.05 })
    const lines = settingsRows(typed, false, anchorOf(typed), typed, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!.lines.map(lineText).join(' ')
    expect(lines).toContain(
      'Your cut: Guardrails can lower your spending by 10% each year the spending share is more than about 1.43 times the savings share. You set 20%, but starting from 5% moves that trigger, because your plan draws about 4.2% this year. Before Guardrails first changes your spending, a cut needs savings more than about 30% behind a steady market. A cut can come only before Alex turns 80.',
    )
    expect(lines).toContain(
      'Your raise: Guardrails can lift your spending by 10% each year the spending share is less than about 0.95 times the savings share. You set 20%, but starting from 5% moves that trigger, because your plan draws about 4.2% this year. Before Guardrails first changes your spending, a raise needs savings more than about 5% ahead of a steady market. A raise also needs you to draw a smaller share of your savings: under 4%, if it starts at 5%.',
    )
    expect(lines, 'the box’s condition never leads a typed start').not.toContain('each year the spending share is over 20% higher')
    // A worked-out start keeps the box's lead.
    expect(text(G_SEED)).toContain('lower your spending by 10% each year the spending share is over 20% higher than the savings share. Before Guardrails first changes your spending')
  })

  // A5 (intake-settings [4]): a move whose age the first person has passed says so after its line, in the drawer's words.
  // budgetguardrails: Alex 68, Sam 70.
  it('A5: a cut or raise age already passed is said after that move’s line', () => {
    // Round 2's S1 (tests [3]): both of budgetguardrails' people are at or past both ages (Alex 68, Sam 70 against 65 and
    // 68; an equal age is reached, `guardrailsDue`'s strict <), so neither move ever comes, whoever is living.
    const [A, S] = [G_SEED.people[0]!.currentAge, G_SEED.people[1]!.currentAge]
    expect([A, S], '[test setup] the seed’s ages').toEqual([68, 70])
    const lines = seat(gWith({ cutBeforeAge: 65, raiseBeforeAge: 68 }), 'spending-rule').lines.map(lineText)
    const both = (move: string) => `Alex turns ${A} in ${G_SEED.startCalendarYear} and Sam turns ${S}, so this ${move} never comes, even if Sam is later alone.`
    const cut = lines.findIndex((l) => l.startsWith('Your cut:'))
    const raise = lines.findIndex((l) => l.startsWith('Your raise:'))
    expect(lines[cut + 1]).toBe(both('cut'))
    expect(lines[raise + 1], 'an age equal to the person’s own is reached').toBe(both('raise'))
    expect(lines.join(' '), 'never the pointer to an age that is past too').not.toMatch(/B9 uses .* age/)
    expect(seat(G_SEED, 'spending-rule').lines.map(lineText).join(' '), 'ages ahead: no line').not.toContain('never comes')
    expect(seat(gWith({ cutBeforeAge: 65, cutSize: 0 }), 'spending-rule').lines.map(lineText).join(' '), 'no cut: no line for it').not.toContain('never comes')
  })

  it('a plan opened in the year after its first: the ages were reached in the plan’s own year', () => {
    const d = gWith({ cutBeforeAge: 65, cutSize: 0.1, raiseBeforeAge: 90 })
    const lines = settingsRows(d, false, planClockAnchor(d.startCalendarYear, d.startCalendarYear + 1), d).methodology.flatMap((r) => r.lines.map(lineText))
    expect(lines).toContain(`Alex turned 68 in ${d.startCalendarYear} and Sam turned 70, so this cut never comes, even if Sam is later alone.`)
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
    const one = (move: string) => `Alex turns ${A} in ${G_SEED.startCalendarYear}, so this ${move} never comes while Alex is alive. If Sam is later alone, B9 uses Sam’s age.`
    expect(pastLines(styled(d66, { cutBeforeAge: 68, raiseBeforeAge: 68 }))).toEqual([one('cut'), one('raise')])
    // Cut 65 (Sam past it too), raise 68 (Sam under it): each line from its own move's age.
    expect(pastLines(styled(d66, { cutBeforeAge: 65, raiseBeforeAge: 68 }))).toEqual([
      `Alex turns ${A} in ${G_SEED.startCalendarYear} and Sam turns ${S}, so this cut never comes, even if Sam is later alone.`,
      one('raise'),
    ])
    // Sam at the cut's age exactly (66): reached, as the first person's equal age is.
    expect(pastLines(styled(d66, { cutBeforeAge: 66, raiseBeforeAge: 80 }))).toEqual([
      `Alex turns ${A} in ${G_SEED.startCalendarYear} and Sam turns ${S}, so this cut never comes, even if Sam is later alone.`,
    ])
    // The you-forms (the first person unnamed) and the no-name forms (the second person unnamed).
    expect(pastLines(styled(named(d66, '', 'Sam'), { cutBeforeAge: 65, raiseBeforeAge: 68 }))).toEqual([
      `You turn ${A} in ${G_SEED.startCalendarYear} and Sam turns ${S}, so this cut never comes, even if Sam is later alone.`,
      `You turn ${A} in ${G_SEED.startCalendarYear}, so this raise never comes while you are alive. If Sam is later alone, B9 uses Sam’s age.`,
    ])
    expect(pastLines(styled(named(d66, 'Alex', ''), { cutBeforeAge: 65, raiseBeforeAge: 68 }))).toEqual([
      `Alex turns ${A} in ${G_SEED.startCalendarYear} and your spouse turns ${S}, so this cut never comes, even if your spouse is later alone.`,
      `Alex turns ${A} in ${G_SEED.startCalendarYear}, so this raise never comes while Alex is alive. If your spouse is later alone, B9 uses your spouse’s age.`,
    ])
    expect(pastLines(styled(named(d66, '', ''), { cutBeforeAge: 65, raiseBeforeAge: 65 }))).toEqual([
      `You turn ${A} in ${G_SEED.startCalendarYear} and your spouse turns ${S}, so this cut never comes, even if your spouse is later alone.`,
      `You turn ${A} in ${G_SEED.startCalendarYear} and your spouse turns ${S}, so this raise never comes, even if your spouse is later alone.`,
    ])
    // The second person's age unknown: the pointer form.
    const noAge = { ...G_SEED, people: [G_SEED.people[0]!, { ...G_SEED.people[1]!, currentAge: undefined }] } as unknown as ScenarioDraft
    expect(pastLines(styled(noAge, { cutBeforeAge: 65, raiseBeforeAge: 80 }))).toEqual([one('cut')])
    // The drawer-settings adversary's household (Alex 81, Sam 79, both ages at their default 80): two lines, never alike.
    const old = { ...G_SEED, people: [{ ...G_SEED.people[0]!, currentAge: 81 }, { ...G_SEED.people[1]!, currentAge: 79 }] } as unknown as ScenarioDraft
    const two = pastLines(old)
    expect(two).toEqual([
      `Alex turns 81 in ${G_SEED.startCalendarYear}, so this cut never comes while Alex is alive. If Sam is later alone, B9 uses Sam’s age.`,
      `Alex turns 81 in ${G_SEED.startCalendarYear}, so this raise never comes while Alex is alive. If Sam is later alone, B9 uses Sam’s age.`,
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
        .find((l) => l.startsWith('Guardrails starts from the share you entered'))!
    }
    const NOW = 0.0419674
    const HEAD = (rate: string) =>
      `Guardrails starts from the share you entered: ${rate}%, while your plan draws about 4.2% this year. If you enter more than your plan draws, cuts come later and raises come sooner. Your money can then run out in more futures. If you enter less, cuts come sooner, in any market.`
    // The raise's age passed (60), the cut open (80).
    expect(typedLine({ startingRate: 0.05, raiseBeforeAge: 60 }, NOW)).toBe(
      `${HEAD('5')} At 5%, the first year’s check makes no cut. That takes a share under about 3.5%.`,
    )
    expect(typedLine({ startingRate: 0.03, raiseBeforeAge: 60 }, NOW)).toBe(`${HEAD('3')} At 3%, the first year’s check can make a cut, as any share under about 3.5% can.`)
    // At 6% a raise would be due, but its age is past: no raise is named.
    expect(typedLine({ startingRate: 0.06, raiseBeforeAge: 60 }, NOW)).toBe(
      `${HEAD('6')} At 6%, the first year’s check makes no cut. That takes a share under about 3.5%.`,
    )
    // The cut's age passed (60), the raise open.
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60 }, NOW)).toBe(
      `${HEAD('5')} At 5%, the first year’s check makes no raise. That takes a share over about 5.25%.`,
    )
    expect(typedLine({ startingRate: 0.06, cutBeforeAge: 60 }, NOW)).toBe(`${HEAD('6')} At 6%, the first year’s check can make a raise, as any share over about 5.25% can.`)
    expect(typedLine({ startingRate: 0.03, cutBeforeAge: 60 }, NOW), 'a cut would be due at 3%, but its age is past').toBe(
      `${HEAD('3')} At 3%, the first year’s check makes no raise. That takes a share over about 5.25%.`,
    )
    // Neither can come (both ages passed, or both sizes 0): no first-year sentence at all.
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60, raiseBeforeAge: 68 }, NOW)).toBe(HEAD('5'))
    expect(typedLine({ startingRate: 0.05, cutSize: 0, raiseSize: 0 }, NOW)).toBe(HEAD('5'))
    // This year's share not yet known: the open move alone, in words.
    const noNow = (rate: string) =>
      `Guardrails starts from the share you entered: ${rate}%. If you enter more than your plan draws, cuts come later and raises come sooner. Your money can then run out in more futures. If you enter less, cuts come sooner, in any market.`
    expect(typedLine({ startingRate: 0.05, raiseBeforeAge: 60 })).toBe(`${noNow('5')} A share far below what your plan draws can bring a cut in the first year.`)
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60 })).toBe(`${noNow('5')} A share far above what your plan draws can bring a raise in the first year.`)
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60, raiseBeforeAge: 60 })).toBe(noNow('5'))
    expect(typedLine({ startingRate: 0.05 }), 'both open: both moves named').toBe(`${noNow('5')} A share far from what your plan draws can bring a cut or a raise in the first year.`)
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
    expect(raiseLine({ startingRate: 0.1006 }, 0.0804724)).toContain('a smaller share of your savings: under about 8.05%, if it starts at 10.06%.')
    expect(raiseLine({ startingRate: 0.0437, raiseTriggerShare: 0.1775 }, 0.0804724)).toContain('a smaller share of your savings: under about 3.59%, if it starts at 4.37%.')
    expect(raiseLine({ startingRate: 0.05 }, 0.0419674)).toContain('a smaller share of your savings: under 4%, if it starts at 5%.')
    // A worked-out start: both figures are this year's own share at a tenth, so both "about".
    expect(raiseLine({}, 0.0419674)).toContain('a smaller share of your savings: under about 3.4%, if it starts at about 4.2%.')
  })

  // Round 2's S4 (tests [1]): A2's one-of-you share off the default survivor share, where the old rounded-limit formula
  // (88% × 72.5% = 63.8%, "about 64") parts from the unrounded one: 1 − 0.125 = 87.5%; 87.5% × 72.5% = 63.4375%, about 63.
  it('S4: A2’s one-of-you share at a survivor share of 72.5% works from the unrounded lower limit', () => {
    const fc = { ...FC_SEED, survivorSpendingRatio: 0.725, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.125, upperShare: 0.175 } } as ScenarioDraft
    expect(text(fc)).toContain(
      'When one of you is on your own, the lower limit is 87.5% of your plan’s spending that year. That is about 63% of your spending together. On the costs that drop, one of you spends 72.5% of what the two of you spend. That 72.5% is your plan’s figure, and you can change it in Retirement expenses.',
    )
  })

  // A9 (view-tests [1]): Floor and Ceiling's limit dollars on a one-figure plan with a medical card. The seed: $78,000 a
  // year typed by the month, hold $46,800 ($3,900 a month). With $6,000 of medical held whole the living spending is
  // $72,000: 85% of it plus $6,000 is $67,200 ($5,600 a month); 120% of it plus $6,000 is $92,400 ($7,700 a month).
  it('A9: the limits in dollars with a medical card hold the medical whole', () => {
    const medical = { ...FC_SEED, health: { ...FC_SEED.health, oopMedicalAnnual: 6_000 } } as ScenarioDraft
    expect(seat(medical, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: your spending can go 15% below your plan for the year, or 20% above it. That’s $5,600 to $7,700 a month while you are both living. The $3,900 that can’t be cut is less than the lower limit, so the limit stops a cut first.',
    )
  })

  // The year after a run-out's U11 (KTD10, R12): one paragraph of row 1, right after the line that says the future counts
  // as run out, naming what a year after the run-out pays for living from and what is left out, each with its lean
  // (insight 162). Typed here by hand, so a word moved in the slot reds.
  const afterRunOut = (rule: string): string =>
    `On Probability, the facts about ${rule} also count the years after your money runs out. B9 counts what each year’s income leaves for your spending. Tax, health premiums, medical costs, loan payments, long-term care and purchases come out first. It leaves out Medicaid, help with Medicare’s costs, money still in an HSA, and one-time money or deposits dated later. B9 charges someone under 65 with income below the poverty line the full marketplace premium, where Medicaid might pay instead. So those years can look lower than they would be. B9 also keeps the age you start Social Security, though with no money left you might have to start sooner. So the years before you start can look too low, and the years after too high.`

  it('U11: a Guardrails plan and a Floor and Ceiling plan carry the after-the-run-out paragraph once, right after the run-out line', () => {
    const cases: [ScenarioDraft, string][] = [
      [G_SEED, 'Guardrails'],
      [FC_SEED, 'Floor and Ceiling'],
      [WORKING_G, 'Guardrails'],
      [onePerson(FC_SEED), 'Floor and Ceiling'],
    ]
    for (const [d, rule] of cases) {
      const lines = seat(d, 'spending-rule').lines.map(lineText)
      const at = lines.indexOf(afterRunOut(rule))
      expect(at, `${rule}: the paragraph, word for word`).toBeGreaterThan(0)
      expect(lines[at - 1]!.startsWith('Cuts and raises stop in a future'), `${rule}: right after the run-out line`).toBe(true)
      expect(lines.filter((l) => l.includes('Medicaid')).length, `${rule}: one entry`).toBe(1)
      // The paragraph sits in the plan's own row only, never in the two reading rows.
      for (const other of ['spending-rule-guardrails', 'spending-rule-floor-ceiling'] as const) {
        expect(seat(d, other).lines.map(lineText).join(' ')).not.toContain('Medicaid')
      }
      const p = lines[at]!
      // No dollar figure of its own.
      expect(p).not.toMatch(/\$\d/)
    }
  })

  it('U11: a plan with no spending style carries no after-the-run-out paragraph on any tab', () => {
    for (const d of [unstyled(G_SEED), unstyled(FC_SEED), RETIRED, SAVED]) {
      const all = allRows(d).flatMap((r) => [r.name, ...r.values, ...r.lines.map(lineText)]).join('\n')
      expect(all).not.toContain('Medicaid')
      expect(all).not.toContain('also count the years after your money runs out')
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
