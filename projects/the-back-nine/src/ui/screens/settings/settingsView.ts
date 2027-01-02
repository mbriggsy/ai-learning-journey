/**
 * src/ui/screens/settings/settingsView.ts: the gear's page, Settings (Act 6 · RC18; plan
 * docs/plans/6-rightcapital-ui-plan.md, "RC18"; ref 2.20, `rc-shell/plansettings-02.png`). Pure: no React.
 *
 * Folder tabs (Methodology, then the groups the assumption registry's rows fall into), each a two-column grid of rows.
 * A row is a setting's name, its value, and a plain line under it that changes with the value (the withdrawal order's own
 * explanation, the W answer's value line, the working-year row's arm by `methodologyArmFor`, the left-over line by its
 * shown state). Every row the registry names (`requiredSeats()`) is here: the completeness walk in
 * `__tests__/settingsView.test.ts` is R7's runtime pin.
 *
 * ONE EDITOR PER FACT (insight 058; insight 158): Settings writes nothing itself. An editable row opens its one home: a
 * Profile drawer (the survivor's share, W and the left-over answer, the state, Medicare's extras), whose Save runs the
 * walk's own checks so a refused value never lands; the Action Items tray at the lever's row (the withdrawal order, the
 * Roth plan, the subsidy rules: tried beside the plan and written by Apply, U15's rule); or Tax Strategies (the heirs'
 * bracket, set beside the goal it ranks). A door shows only where its home can act (no hollow door, council 2026-07-03):
 * the tray's withdrawal order needs an account, its Roth row a married couple with pre-tax money or a saved plan
 * (`rothDoorOpen`, the tray's own rule), its pace rows an inherited IRA whose pace is still a choice (`paceOffers`), its
 * subsidy rules a priced pre-65 year. THE TRAY'S DOORS READ THE TRAY'S OWN
 * DRAFT (milestone 3's review, round 2): the tray draws only over a committed reading and reads that reading's draft
 * (`Shell.tsx`'s `offers`), so with no reading committed no tray door draws and no line sends the household to try one,
 * and each tray door's rule reads the committed draft, never the live one an edit may have moved since.
 *
 * READ-ONLY (plan 4.0): a read-only tab shows every value and line and no door at all.
 */
import { saleKept } from '../profile/drawers/oneTimeFields'
import { setWithdrawalSaid, setWithdrawalYearNotes } from '../../setWithdrawalWords'
import { blankBirthMonths } from '../../birthMonthWords'
import { staticDisclosures } from '../../entryCopy'
import { isRothLinePlan, owesBalance, rothStretches, type OneTimeInflow, type OneYearCost, type WhatIfLeverKind } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { afterCostsPct, ratesLineOf } from '../../ownRatesLine'
import { owesDeductedAnswer } from '@intake/accountForm'
import { holdsOwnRates, investingCostOf, marketBeforeCosts, marketFor, withoutMinusZero } from '@intake/ownRates'
import { homeSaleExclusion, niit, solverAssumedHeirBracket } from '@engine/constants'
import { spendsFromFirstStop, laterPremiumsMissing, typedStopsFor } from '@intake/laterStop'
import { blendedMix } from '@intake/householdMix'
import { budgetGoverns } from '@budget/budgetModel'
import { methodologyArmFor, workingCostValueLine } from '@intake/assumptionLines'
import { isWorkingOwner, KIND_TO_BUCKET, draftPretaxTotal, isDateRoute, marketplaceDiscountApplies, nobodyOnMarketplace, workingYearLeftOverShownState } from '@intake/intakeMap'
import { liveMixPath } from '@intake/mixPath'
import { storedPerson } from '@intake/planForOne'
import { formatMoney, formatPercent } from '@intake/moneyFormat'
import { workingYearLeftOverWaitingWords } from '@intake/workingYearLeftOver'
import { LEFT_OVER_FACE, leftOverWordsState, type LeftOverShownState } from '@intake/workingYearLeftOverState'
import { workingYearStateTaxReading, pretaxPremiumsOf } from '@intake/workingYearQuote'
import { composeMedicareExtrasTypicalNote } from '../../healthSheetChrome'
import { medicareExtrasDisclosureView } from '@intake/intakeMap'
import { isInheritedAccount } from '@intake/inheritedIra'
import { METHODOLOGY_DISCLOSURES, leftOverLineKey, methodologyLines, type AssumptionSeat, type MethodologyDisclosure } from '../../assumptionRegistry'
import { rothPlanStartFor, type BandPlanClockAnchor } from '../../bandAnnotations'
import { cashReturnWords } from '../../cashReturn'
import { copy, slots, type CopyKey } from '../../copy'
import { formatBracketPercent } from '../../money'
import { mixWords, yieldTableDateWords, yieldTableRateWords } from '../../yieldDollars'
import { paceOffers, paceWords, POLICY_HELP, policyWords, rothDoorOpen } from '../../workbench/railChrome'
import { lineEchoWords, type CommittedPlanRows } from '../../rothLinePlan'
import { ONE_TIME_WORDS, oneTimeMixOf, tablePerson } from '../../workbench/tableRun'
import { extrasValue, stateLabel, type DrawerTarget } from '../profile/profileView'
import { survivorLineOf } from '../retirement/socialSecurityView'
import { spendRuleRows } from './spendRuleRows'

export const SETTINGS_TABS = ['methodology', 'returns', 'tax', 'health', 'other'] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]

const TAB_LABEL: Readonly<Record<SettingsTab, CopyKey>> = {
  methodology: 'settingsTabMethodology',
  returns: 'settingsTabReturns',
  tax: 'settingsTabTax',
  health: 'settingsTabHealth',
  other: 'settingsTabOther',
}
const TAB_HEAD: Readonly<Record<SettingsTab, CopyKey>> = {
  methodology: 'settingsHeadMethodology',
  returns: 'settingsHeadReturns',
  tax: 'settingsHeadTax',
  health: 'settingsHeadHealth',
  other: 'settingsHeadOther',
}

/** Where an editable row's button goes: its one editing home. */
export type SettingsDoor =
  | { readonly kind: 'drawer'; readonly target: DrawerTarget; readonly label: string }
  | { readonly kind: 'tray'; readonly lever: WhatIfLeverKind; readonly label: string }
  | { readonly kind: 'tax-strategies'; readonly label: string }

/** One plain line under a row's value. A `measured` line (gap 9's U9, part B: a spending rule's other reading, measured)
 *  is typed so on its entry, never detected from its words, and drawn in the page's quieter line style; its opening
 *  words ("The other way, measured:", "Measured:") mark it too, so the style is never the only signal. */
export type SettingsLine = string | { readonly text: string; readonly tone: 'measured' }
/** A line's words, whatever its tone. */
export const lineText = (l: SettingsLine): string => (typeof l === 'string' ? l : l.text)

export interface SettingsRow {
  readonly seat: AssumptionSeat
  readonly name: string
  /** The value, one line each (the market row's three moments; one person's extras each). */
  readonly values: readonly string[]
  /** The plain lines under the value: what it means, following the value. */
  readonly lines: readonly SettingsLine[]
  /** Absent on a read-only tab, and where the home cannot act. */
  readonly door?: SettingsDoor
  /** The row's lines sit in a native disclosure under its name (gap 9's U9, part B: how B9 reads each spending rule).
   *  `open` on first draw; `note`, on a row drawn closed, the one sentence always shown beside it that says what is
   *  inside (outside the disclosure, so it is true open or closed). Absent: the lines are always shown. */
  readonly fold?: { readonly open: boolean; readonly note?: string }
  /** Rows of one block that the page keeps together in ONE column at every width (U10's second read, A-L1: the spending
   *  style's three rows; split over the grid's two columns, a reading row sat under Roth and read as part of it). Absent:
   *  a row of its own. */
  readonly group?: 'spending-style'
  /** The door sits right under the value box, before the lines (U10's second read, A-L3: the spending style's own row,
   *  whose many lines pushed it far below the setting it changes). Absent: after the lines. */
  readonly doorFirst?: true
}

export interface SettingsView {
  readonly title: string
  readonly intro: string
  readonly tabsLabel: string
  readonly tabs: readonly { readonly id: SettingsTab; readonly label: string }[]
  readonly tab: SettingsTab
  readonly heading: string
  readonly rows: readonly SettingsRow[]
  /** Under the Methodology grid: where the household's own facts live (Settings is the assumptions, not the facts). */
  readonly footnote?: string
  /** The app's one honest-limits line (R13), on the Methodology tab alone: Briggsy took it off every page (2026-12-18). */
  readonly about?: string
}

export interface SettingsInput {
  readonly draft: ScenarioDraft
  readonly tab: SettingsTab
  readonly readOnly: boolean
  /** The shell's one plan-clock anchor (the Roth row names the conversion's calendar year through it, U17 §S1). */
  readonly anchor: BandPlanClockAnchor
  /** The draft the Action Items tray reads (the committed reading's), or null while no reading is committed (no tray). */
  readonly trayDraft: ScenarioDraft | null
  /** The committed answer's rows (gap 6's KTD11): a line plan's echo names the years they fill to its line. Absent or
   *  null while none are in hand, when the echo names the line alone. */
  readonly committedRows?: CommittedPlanRows | null
  /** The plan's own first-year share of savings drawn, a fraction, as the Living drawer gets it (the shell's
   *  `steadyStats`; all-retired route only): the spending style's typed-start line sets it beside the typed share
   *  (measured ruling 2, b9-100). Absent before that run lands and on a plan still working. */
  readonly startRateNow?: number
  /** What this year's starting share leaves out, off the year's own row (the shell's `oneTimeNow`). */
  readonly oneTimeNow?: readonly OneYearCost[]
}

/** Percent with its glyph ("5%", "4.1%"), read straight off the plan's market (`marketFor`), never re-typed. */
const pct = (fraction: number): string => `${formatPercent(fraction)}%`
/** A growth figure after inflation, to a tenth: his own is worked out from the one he entered. */
const pct1 = (fraction: number): string => `${formatPercent(withoutMinusZero(fraction), 1)}%`

const disclosure = (id: MethodologyDisclosure['id']): MethodologyDisclosure => {
  const m = METHODOLOGY_DISCLOSURES.find((x) => x.id === id)
  if (m === undefined) throw new Error(`settingsView: no methodology row ${id}`)
  return m
}

/** A methodology disclosure as a row: its name, its lines for this draft's arm (the working-year row reads the W arm
 *  where the run carries W, one state-tax line by the W answer's reading, one left-over line by the shown state, and no
 *  early-withdrawal line while the plan leaves retirement accounts alone before 59½). */
/** One one-time item's line on Settings, in its card's words: a gift's amount and year; a sale's year and what it keeps,
 *  or, closed by the save (R17), only that it closed. Exhaustive over the kind (insight 147). */
function settingsOneTimeValue(d: ScenarioDraft, item: OneTimeInflow): string {
  switch (item.kind) {
    case 'gift':
      return `${item.name}: ${slots.oneTimeComesIn(formatMoney(item.amountReal), item.year)}`
    case 'homeSale':
      return slots.settingsHomeSaleValue(item.name, item.year, item.closed === true ? null : formatMoney(Math.round(saleKept(d, item))))
    default: {
      const _exhaustive: never = item
      return _exhaustive
    }
  }
}

/** The shown state whose words a left-over line reads on this page (`leftOverWordsState`): while the figure for a working
 *  year is out of date, a stored "Spent" or "Not sure" reads its own line, never the "Until you update…" wait. */
const leftOverWords = (d: ScenarioDraft): LeftOverShownState => leftOverWordsState(workingYearLeftOverShownState(d), d.workingYearLeftOver?.kind)

/** The methodology lines that speak of two people, on a plan for the one left: the words for one, or null for a line that only
 *  two living people can need. */
const FOR_ONE: Readonly<Partial<Record<CopyKey, string | null>>> = {
  assumptionLongevityValue: copy.settingsLongevityOne,
  assumptionWorkingYearTaxValue: copy.settingsWorkingTaxNoneOne,
  assumptionWorkingYearTaxOmissions: copy.settingsWorkingTaxOtherOne,
  assumptionWorkingYearCheckLeftOverSaved: copy.settingsLeftOverSavedOne,
  assumptionWorkingYearCheckSurvivorYear: null,
  assumptionWorkingYearCheckSpouseMedicare: null,
}

function disclosureRow(d: ScenarioDraft, id: MethodologyDisclosure['id'], values: readonly string[] = []): SettingsRow {
  const m = disclosure(id)
  const keys =
    m.workingCostLineKeys === undefined
      ? m.lineKeys
      : methodologyLines(m, methodologyArmFor(d), workingYearStateTaxReading(d), leftOverWords(d), workingYearLeftOverWaitingWords(d), d.retirementAccountsHeld === true ? 'held' : 'free', laterPremiumsMissing(d) ? 'no-premiums' : spendsFromFirstStop(d), blankBirthMonths(d).length > 0 ? 'blank' : 'in', pretaxPremiumsOf(d).some((x) => x > 0), d.enteredAccounts.some((a) => owesDeductedAnswer(a, isWorkingOwner(d, a.ownerIndex))) ? 'unanswered' : 'settled')
  // Someone living under 65 can pass before it, and nobody else can.
  const early = id === 'longevity' && d.people.some((p) => (p.currentAge ?? 65) < 65)
  if (d.forOne === undefined) return { seat: m.seat, name: copy[m.nameKey], values, lines: [...keys.map((k) => copy[k]), ...(early ? [d.people.length === 1 ? copy.settingsLongevityEarlyOne : copy.assumptionLongevityEarly] : [])] }
  return { seat: m.seat, name: id === 'working-year-tax' ? copy.settingsWorkingTaxNameOne : copy[m.nameKey], values, lines: [...keys.flatMap((k) => (k in FOR_ONE ? (FOR_ONE[k] ?? []) : [copy[k]])), ...(early ? [copy.settingsLongevityEarlyOne] : [])] }
}

const personName = (d: ScenarioDraft, i: 0 | 1): string => tablePerson(d, i, 0, 0).possessive

/** Every tab's rows for a draft: the one composer the page and the completeness walk both read. */
export function settingsRows(
  d: ScenarioDraft,
  readOnly: boolean,
  anchor: BandPlanClockAnchor,
  trayDraft: ScenarioDraft | null,
  committedRows: CommittedPlanRows | null = null,
  startRateNow?: number,
  oneTimeNow?: readonly OneYearCost[],
): Readonly<Record<SettingsTab, readonly SettingsRow[]>> {
  const door = <T extends SettingsDoor>(can: boolean, value: T): { readonly door?: T } => (!readOnly && can ? { door: value } : {})
  /** A tray door: the tray draws (a committed reading) and its own rule, on its own draft, offers the row. */
  const trayDoor = <T extends SettingsDoor>(rule: (t: ScenarioDraft) => boolean, value: T) => door(trayDraft !== null && rule(trayDraft), value)
  const dateRoute = isDateRoute(d)

  // ── Methodology: the calculation options ──
  const drawdown: SettingsRow = {
    seat: 'drawdown',
    name: copy.assumptionDrawdownName,
    values: [policyWords(d.drawdownPolicy, d.drawdownOrder)],
    lines: [copy[POLICY_HELP[d.drawdownPolicy]], ...(d.setWithdrawals ?? []).flatMap((w) => [slots.settingsSetSaid(setWithdrawalSaid(d, w)), ...setWithdrawalYearNotes(d, w)]), ...(d.forOne?.lateSetWithdrawal === true ? [slots.setWithdrawalsLate(tablePerson(d, 1, 0, 0))] : []), ...((d.setWithdrawals ?? []).length > 0 ? [copy.cashFlowsSetNote] : [])],
    ...trayDoor((t) => t.enteredAccounts.length > 0, {
      kind: 'tray',
      lever: 'withdrawal-order',
      label: d.drawdownPolicy === 'proportional' ? copy.leverSequencingCta : copy.leverSequencingEditCta,
    } as const),
  }
  const roth = d.rothConversion
  const several = roth !== undefined && rothStretches(roth).length > 1
  const rothRow: SettingsRow = {
    seat: 'roth-conversion',
    name: copy.assumptionRothName,
    values:
      roth === undefined
        ? [copy.assumptionNoneApplied]
        : // One line a stretch.
          rothStretches(roth).map((s) => {
            // A line plan (gap 6's KTD11): the line and the years the committed rows fill to it, never an amount.
            if (isRothLinePlan(s)) return lineEchoWords(s, committedRows, { plan: roth, startCalendarYear: d.startCalendarYear })
            const start = rothPlanStartFor(anchor, s.startYearOffset)
            return slots.rothPlanEcho(formatMoney(s.annualAmountReal), start.year, start.passed, s.years)
          }),
    // With no pre-tax money, the line says nothing moves (a saved plan converts nothing until there is some to move). The
    // none-line names the tray only where the tray draws the Roth row (a committed reading, and `rothDoorOpen` on its
    // draft), and "apply it there" only where the tab can apply.
    lines: [
      // Beside an inherited IRA, "no pre-tax savings" would be false and "until it holds some" would point at money
      // that can never convert (R24), so both arms name the household's own savings there.
      // A pre-tax account still owing its balance (note 27) is not "no pre-tax savings".
      draftPretaxTotal(d) <= 0 && !d.enteredAccounts.some((a) => KIND_TO_BUCKET[a.kind] === 'pretax' && owesBalance(a))
        ? roth !== undefined
          ? d.enteredAccounts.some(isInheritedAccount)
            ? several ? copy.settingsRothPlansInheritedOnly : copy.settingsRothPlanInheritedOnly
            : several ? copy.settingsRothPlansNoPretax : copy.settingsRothPlanNoPretax
          : d.enteredAccounts.some(isInheritedAccount)
            ? copy.settingsRothNoneInheritedOnly
            : copy.settingsRothNoneNoPretax
        : roth !== undefined
          ? several ? copy.settingsRothPlansLine : copy.settingsRothPlanLine
          : trayDraft === null || !rothDoorOpen(trayDraft)
            ? copy.settingsRothNoneLineNoTray
            : readOnly
              ? copy.settingsRothNoneLineReadOnly
              : copy.settingsRothNoneLine,
    ],
    ...trayDoor(rothDoorOpen, { kind: 'tray', lever: 'roth', label: roth === undefined ? copy.leverRothDoorCta : several ? copy.leverRothDoorEditSeveralCta : copy.leverRothDoorEditCta } as const),
  }
  const one = d.forOne
  const survivor: SettingsRow = {
    seat: 'survivor-ratio',
    name: one !== undefined ? copy.settingsShareName : copy.assumptionSurvivorRatioLabel,
    values: [`${formatPercent(d.survivorSpendingRatio)}%`],
    lines: [one !== undefined ? copy.settingsShareLine : copy.assumptionSurvivorRatioHelp],
    ...door(true, { kind: 'drawer', target: { kind: 'living' }, label: one !== undefined ? copy.settingsShareDoor : copy.settingsSurvivorRatioDoor } as const),
  }
  const methodology: SettingsRow[] = [drawdown, rothRow]
  // Each inherited IRA's pace (U17): one row, a line per account (as Medicare's extras name each person), its one door the
  // tray's pace rows (the door lands on the first account's rule; a door per account would land there too).
  const paces = paceOffers(d)
  if (paces.length > 0) {
    methodology.push({
      seat: 'inherited-pace',
      name: copy.assumptionInheritedPaceName,
      values: paces.map((p) => `${p.label}: ${paceWords(p.plan, p.lastYear)}`),
      lines: [copy.settingsPaceLine],
      ...trayDoor((t) => paceOffers(t).length > 0, { kind: 'tray', lever: 'inherited-pace', label: copy.settingsPaceDoor } as const),
    })
  }
  // How one-time money counts (gap 5's U5, R14; the home sale's since U11): a line per item in its card's words, then the
  // rule, then each kind's tax line by the kinds the plan holds ("adds no tax" is a gift's alone). No door:
  // each item's one home is its Profile → Income drawer (insight 058). The heir line only where an item is one person's.
  const oneTime = d.oneTimeInflows ?? []
  const mix = oneTimeMixOf(oneTime.map((item) => item.kind))
  if (mix !== null) {
    const gifts = mix !== 'sale'
    const sales = mix !== 'gift'
    methodology.push({
      seat: 'one-time-money',
      name: ONE_TIME_WORDS[mix].settingsName,
      values: oneTime.map((item) => settingsOneTimeValue(d, item)),
      lines: [
        copy.settingsOneTimeLine,
        ...(oneTime.some((item) => item.kind === 'homeSale' && item.closed === true && item.year >= d.startCalendarYear) ? [copy.settingsOneTimeClosedLine] : []),
        ...(gifts ? [copy.settingsOneTimeGiftLine] : []),
        ...(sales
          ? [
              one !== undefined
                ? slots.settingsSaleLineOne(formatMoney(homeSaleExclusion.value.joint), formatMoney(homeSaleExclusion.value.single), one.year + 1 >= d.startCalendarYear ? one.year + 1 : null)
                : slots.settingsOneTimeSaleLine(formatMoney(homeSaleExclusion.value.joint), formatMoney(homeSaleExclusion.value.single)), copy.settingsOneTimeSaleUnknowable]
          : []),
        ...(oneTime.some((item) => 'heirIndex' in item && item.heirIndex !== undefined) ? [copy.settingsOneTimeHeirLine] : []),
      ],
    })
  }
  // The spending style (gap 9's U9, part B; R24): three rows, shown exactly when the plan holds a style (`spendRuleRows`):
  // what the plan's rule does to this household, then how B9 reads each rule, the plan's own first. Its door is the Living
  // expenses drawer, the style's one home; the two reading rows have none.
  methodology.push(...spendRuleRows(d, door, startRateNow, oneTimeNow, anchor.yearsSincePlanBuilt > 0 ? anchor.startCalendarYear : undefined))
  // On a plan for the one left the share steps down each card typed for two, and nothing once those are saved again.
  const shareInUse = one === undefined || one.forTwo.retirement || (one.forTwo.working && d.people[0].workStatus === 'working') || (one.forTwo.deductions && (d.taxDeductions?.giving?.amount ?? 0) > 0)
  if (shareInUse) methodology.push(survivor)
  if (dateRoute) {
    // W: the value line is the sentence (it names the figure and where it came from, or that it is unanswered or stale).
    methodology.push({
      seat: 'working-year-cost',
      name: copy.assumptionWorkingCostName,
      values: [workingCostValueLine(d)],
      lines: [],
      ...door(true, { kind: 'drawer', target: { kind: 'working-cost' }, label: copy.settingsWorkingCostDoor } as const),
    })
    // The left-over answer, only where the question is asked (R3's shown state; `LEFT_OVER_FACE`'s 'none' asks nothing).
    const shownState = workingYearLeftOverShownState(d)
    if (LEFT_OVER_FACE[shownState] !== 'none') {
      methodology.push({
        seat: 'working-year-left-over',
        name: copy.assumptionWorkingCostLeftOverName,
        values: [],
        lines: [copy[leftOverLineKey(leftOverWords(d), workingYearLeftOverWaitingWords(d))]],
        // The door's verb follows the state: unanswered, answer it; answered, change it; waiting on W, the drawer opens
        // on W's own question first (the W row's words). None with a first stop entered for this year: the drawer draws no working
        // year then, so it asks nothing of what one leaves.
        ...door(typedStopsFor(d)?.firstStop !== 0, {
          kind: 'drawer',
          target: { kind: 'working-cost' },
          label:
            shownState === 'absent'
              ? copy.settingsLeftOverDoor
              : LEFT_OVER_FACE[shownState] === 'waiting'
                ? copy.settingsWorkingCostDoor
                : copy.settingsLeftOverChangeDoor,
        } as const),
      })
    }
  }

  // ── Return assumptions: the plan's market (B9's, with any rate of his own over it), and the standing floor line (F8) ──
  // B9 shows each average before what investing costs, then after it: the one a run uses.
  const mkt = marketBeforeCosts(d)
  const costs = investingCostOf(d) !== undefined
  const run = marketFor(d)
  const ownRates = holdsOwnRates(d)
  const market = disclosureRow(d, 'market', [
    slots.assumptionMarketStocks(pct1(mkt.stock.mean), pct(mkt.stock.stdDev), costs ? afterCostsPct(run.stock.mean) : undefined),
    slots.assumptionMarketBonds(pct1(mkt.bond.mean), pct(mkt.bond.stdDev), costs ? afterCostsPct(run.bond.mean) : undefined),
    slots.assumptionMarketCash(cashReturnWords()),
    d.ownRates?.inflationPct === undefined ? slots.assumptionMarketInflation(pct(mkt.inflation.mean)) : slots.assumptionMarketInflationOwn(pct(mkt.inflation.mean)),
    slots.assumptionMarketCosts(d.investingCostPct === undefined ? null : pct(d.investingCostPct / 100), costs),
  ])
  const returns: SettingsRow[] = [
    {
      ...market,
      lines: [
        ...(ownRates ? [ratesLineOf(d)!] : []),
        // B9's own source, said while either growth figure is still B9's.
        ...(d.ownRates?.stockPct === undefined
          ? d.ownRates?.bondPct === undefined
            ? market.lines
            : [slots.assumptionMarketProvenanceOne('stock')]
          : d.ownRates.bondPct === undefined
            ? [slots.assumptionMarketProvenanceOne('bond')]
            : []),
        copy.assumptionMarketCashProvenance,
        copy.assumptionMarketFloorNote,
      ],
      // With a cost his only figure there, the button names it and the drawer opens at it: Net Worth's own line has gone by then.
      ...door(true, {
        kind: 'drawer',
        ...(!ownRates && d.investingCostPct !== undefined
          ? { target: { kind: 'own-rates', section: 'costs' }, label: copy.settingsOwnCostsChangeDoor }
          : { target: { kind: 'own-rates' }, label: ownRates ? copy.settingsOwnRatesChangeDoor : copy.settingsOwnRatesDoor }),
      } as const),
    },
  ]

  // ── Tax assumptions ──
  const state = d.retirementState
  const stateRow: SettingsRow = {
    seat: 'retirement-state',
    name: copy.stateResidenceLegend,
    // Unanswered, the box says only that (Profile's card sentence would repeat the line under it); the line says the
    // plan prices no state income tax, and whether the bill is in the numbers depends on what the household did (the
    // budget twin names the budget's own mechanism, the O16 chair fix).
    values: [state === undefined ? copy.profileNotAnswered : stateLabel(state)],
    lines: [state === undefined ? (budgetGoverns(d.budget) ? copy.assumptionStateUnsetNoteBudget : copy.assumptionStateUnsetNote) : copy.settingsStateLine],
    ...door(true, { kind: 'drawer', target: { kind: 'state' }, label: copy.settingsStateDoor } as const),
  }
  // The surtax build's U5 (KTD11): how the 3.8% tax on investment income is counted, after the working-year row. Hand-built
  // (the one-time-money row's shape), because its line is a slot fed from `niit.value`, never a `METHODOLOGY_DISCLOSURES`
  // entry's static keys. Every household: the engine charges it wherever income passes the line. No door.
  const surtax = niit.value
  const investmentTaxRow: SettingsRow = {
    seat: 'investment-income-tax',
    name: copy.assumptionInvestmentTaxName,
    values: [],
    lines: [one !== undefined ? slots.settingsSurtaxLineOne(formatPercent(surtax.rate), formatMoney(surtax.thresholdSingle)) : slots.assumptionInvestmentTaxLine(formatPercent(surtax.rate), formatMoney(surtax.thresholdMfj), formatMoney(surtax.thresholdSingle))],
  }
  // The yearly yield build's U5 (R17): how the interest and dividends are figured, after the surtax row, hand-built the same
  // way (its line carries the yield table's as-of date). Every household: the run charges the yield wherever it holds
  // taxable money, and money the run itself builds is estimated. No door: an account's forms are its drawer's. The U6 fix
  // round (M4, M5, M30): the line names the mix the estimate reads (the blend over every entered account, the producer's
  // own `householdYieldMix` input; none where it does not resolve) and quotes the table's three yields.
  const blend = blendedMix(d.enteredAccounts, d.tickerClassifications)
  const yieldRow: SettingsRow = {
    seat: 'taxable-yield',
    name: copy.assumptionYieldName,
    values: [],
    lines: slots.assumptionYieldLine(yieldTableDateWords(), blend === null ? null : mixWords(blend.mix), yieldTableRateWords(), liveMixPath(d)?.byYear).split('\n'),
  }
  const tax: SettingsRow[] = [stateRow, disclosureRow(d, 'conversion-tax'), disclosureRow(d, 'working-year-tax'), investmentTaxRow, yieldRow]
  // The heirs' bracket ranks only the leave-more goal's strategies: anywhere else a row would be a hollow door. Unchosen,
  // the line says the figure is the tool's starting one (Tax Strategies' own words beside its picker).
  if (d.chosenGoal === 'leave-more') {
    tax.push({
      seat: 'heir-bracket',
      name: copy.assumptionHeirBracketLabel,
      values: [slots.assumptionHeirBracketOption(formatBracketPercent(d.heirBracket ?? solverAssumedHeirBracket.value))],
      lines: [
        copy.assumptionHeirBracketHelp,
        ...(d.heirBracket === undefined ? [slots.taxStratHeirDefault(formatBracketPercent(solverAssumedHeirBracket.value))] : []),
      ],
      ...door(true, { kind: 'tax-strategies', label: copy.settingsHeirDoor } as const),
    })
  }

  // ── Health care assumptions ──
  const enhanced = d.enhancedSubsidies === true
  const typicalNote = composeMedicareExtrasTypicalNote(medicareExtrasDisclosureView(d))
  const health: SettingsRow[] = [
    // No discount rules to show where everyone under 65 has another plan.
    ...(nobodyOnMarketplace(d)
      ? []
      : [
          {
            seat: 'subsidy-regime' as const,
            name: copy.assumptionRegimeName,
            values: [enhanced ? copy.leverHealthRegimeEnhanced : copy.leverHealthRegimeReverted],
            lines: [enhanced ? copy.leverHealthRegimeEnhancedHelp : copy.leverHealthRegimeRevertedHelp],
            ...trayDoor(marketplaceDiscountApplies, { kind: 'tray', lever: 'aca-subsidy', label: copy.settingsAcaDoor } as const),
          },
        ]),
    {
      seat: 'medicare-extras',
      name: copy.assumptionMedicareExtrasName,
      values: (one !== undefined ? ([0] as const) : ([0, 1] as const)).map((i) => `${slots.profileExtrasOf(personName(d, i))}: ${extrasValue(d, i)}`),
      lines: typicalNote !== undefined ? [typicalNote] : [],
      ...door(true, { kind: 'drawer', target: { kind: 'medicare' }, label: copy.settingsMedicareDoor } as const),
    },
  ]

  // ── Other assumptions: the non-parameter methodology, disclosed (council supersession #1) ──
  const other: SettingsRow[] = [
    disclosureRow(d, 'longevity'),
    // The household's own cut, or that none is entered: one editor, the Social Security drawer (either person's holds the box).
    {
      ...disclosureRow(d, 'social-security-cut', [d.socialSecurityCutPct === undefined ? copy.ssCutNone : slots.ssCutValue(d.socialSecurityCutPct)]),
      ...door(true, { kind: 'drawer', target: { kind: 'social-security', index: storedPerson(d, 0) }, label: copy.settingsSsCutDoor } as const),
    },
    one === undefined ? disclosureRow(d, 'survivor-ss') : { ...disclosureRow(d, 'survivor-ss'), name: slots.settingsRecordOne(tablePerson(d, 1, 0, 0).possessive), values: [survivorLineOf(d, anchor.startCalendarYear + anchor.yearsSincePlanBuilt)].filter((x) => x !== null) },
    // With one person there is no order to who lives longer.
    ...(one === undefined ? [disclosureRow(d, 'outlive-order')] : []),
  ]

  return { methodology, returns, tax, health, other }
}

export function settingsView({ draft, tab, readOnly, anchor, trayDraft, committedRows, startRateNow, oneTimeNow }: SettingsInput): SettingsView {
  const rows = settingsRows(draft, readOnly, anchor, trayDraft, committedRows ?? null, startRateNow, oneTimeNow)[tab]
  return {
    title: copy.settingsTitle,
    intro: readOnly ? copy.settingsIntroReadOnly : copy.settingsIntro,
    tabsLabel: copy.settingsTabsLabel,
    tabs: SETTINGS_TABS.map((id) => ({ id, label: copy[TAB_LABEL[id]] })),
    tab,
    heading: copy[tab === 'returns' && (holdsOwnRates(draft) || draft.investingCostPct !== undefined) ? 'settingsHeadReturnsOwn' : TAB_HEAD[tab]],
    rows,
    ...(tab === 'methodology' ? { footnote: copy.settingsNotShownHere, about: `${staticDisclosures.honestLimitsScope} ${staticDisclosures.honestLimitsValidate}` } : {}),
  }
}
