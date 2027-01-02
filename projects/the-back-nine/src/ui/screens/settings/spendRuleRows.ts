/**
 * src/ui/screens/settings/spendRuleRows.ts: the methodology seat for a plan's spending style (gap 9's U9, part B; R24).
 * Three hand-built rows (the one-time-money row's shape), shown exactly when the plan holds a style:
 *  - `spending-rule`: what the plan's own rule does to this household, its settings read from the draft as sentences
 *    after the sentence that defines their words; its only measured figures are the steady market's (1.9). Since U10's
 *    walk (b9-100, the chair's A-L1 and §5: every seat found the section too long) the reader meets, in order, the scope
 *    line, "not free", what the rule does and the plan's own cut, raise or limits (Floor and Ceiling's in dollars on a
 *    one-figure plan), then that a future can still run out and the year the plan as entered would have run out; the
 *    rest of the row follows. At a lower limit of 0 the zero line sits right after the scope line (U10's
 *    small read, L-H3 fork (a));
 *  - `spending-rule-guardrails` and `spending-rule-floor-ceiling`: how B9 reads each rule, and what B9 measured where it
 *    tried another reading. Both show (a what-if can try the other one, and R24 asks for both), the plan's own rule's
 *    row first, the other's name saying it is the other spending style; the other rule's settings are its defaults'.
 *    Both open CLOSED since U10's walk (the plan's own row opened on load by round 2's call; five of five seats asked for
 *    it shut), the other rule's with its always-shown sentence.
 * Every paragraph is one entry of `lines`. A measured paragraph follows its reading at once ("The other way, measured:"
 * or "Measured:"). The words are the lead's (`seat-words-v3.md`, b9-98); every SETTING is read here, every MEASURED
 * figure is a fixed fact typed in the copy (`docs/decisions/spending-rule-measure.md`).
 */
import type { FloorCeilingStyleV15, GuardrailsStyleV15, OneYearCost } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { appDefaultEraFor, CURRENT_APP_DEFAULT_VERSION } from '@shared/appDefaults'
import { budgetGoverns } from '@budget/budgetModel'
import { isDateRoute } from '@intake/intakeMap'
import { typedStopsFor } from '@intake/laterStop'
import { formatMoney, formatPercent, snapPercentToShown } from '@intake/moneyFormat'
import { oneYearCostsIn } from '@intake/oneYearCosts'
import { holdFigureAnswered } from '@intake/spendingStyle'
import { planCountsCare } from '@intake/longTermCare'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { copy, slots } from '../../copy'
import { floorCeilingBudgetDollars, floorCeilingDollars } from '../../floorCeilingDollars'
import { essentialsStepDown, firstCheckOf, levelBudgetOf, triggerReadingOf, wholeDollars, type LevelBudget } from '../../spendStyleFigures'
import { styleName } from '../../spendingStyleName'
import { tablePerson } from '../../workbench/tableRun'
import type { SettingsDoor, SettingsLine, SettingsRow } from './settingsView'

/** A setting as the page prints it, at the drawer box's own grain ("20", "4.4", "87.5", "12.25"; U11's A2). */
const pctOf = (fraction: number): string => formatPercent(fraction)
const dollars = (n: number): string => formatMoney(Math.round(n))
/** A measured paragraph: typed so on its entry (drawn in the page's quieter line style), never read off its words. */
const measured = (text: string): SettingsLine => ({ text, tone: 'measured' })

/** The three rows for a plan that holds a style, else none. `door` is the page's own door rule (no door read-only).
 *  `startRateNow`: the plan's own first-year share of savings drawn, a fraction, as the Living drawer gets it (the
 *  shell's `steadyStats`, all-retired route only); absent before that run lands and on a plan still working. `aged`: the
 *  plan's first year once the calendar has passed it, so its share is that year's by name, never "this year"'s. */
export function spendRuleRows(
  d: ScenarioDraft,
  door: (can: boolean, value: SettingsDoor) => { readonly door?: SettingsDoor },
  startRateNow?: number,
  oneTimeNow?: readonly OneYearCost[],
  aged?: number,
): SettingsRow[] {
  const style = d.spendingStyle
  if (style === undefined) return []
  const gPlan = style.style === 'guardrails'
  const rule = styleName(style.style)
  const oneFigure = !budgetGoverns(d.budget)
  const couple = d.people.length > 1
  const working = isDateRoute(d)
  // With stops entered the style moves a count, never a date, as for a retired plan.
  const findsDate = working && typedStopsFor(d) === undefined
  // A plan that counts a long-term care cost: its first-year figures are the steady market's alone (`CARE_FIRST_CHECK`, copy.ts).
  const care = planCountsCare(d.longTermCareByPerson)
  const first = tablePerson(d, 0, 0, 0)
  const second = tablePerson(d, 1, 0, 0)
  // The settings each row speaks for: the plan's own for its rule, the defaults' one home for the other.
  const g: GuardrailsStyleV15 = style.style === 'guardrails' ? style : guardrailsAtDefaults()
  const fc: FloorCeilingStyleV15 = style.style === 'floor-and-ceiling' ? style : floorCeilingAtDefaults()
  // The limits as shares of the plan, printed at the box's grain (U11's A2: a lower share of 12.5% is "87.5", never a
  // rounded "88"); every dollar worked from them reads the unrounded shares.
  const lowShare = 1 - fc.lowerShare
  const highShare = 1 + fc.upperShare
  const low = pctOf(lowShare)
  const high = pctOf(highShare)
  const holdAnswered = holdFigureAnswered(d.holdFigureReal)

  // ── Row 1: what the plan's own rule does to this household ──
  const period = d.spendEntryPeriod === 'month' ? 'month' : 'year'
  const holdValue = oneFigure
    ? [holdAnswered ? slots.settingsSpendRuleHoldValue(dollars(period === 'month' ? d.holdFigureReal! / 12 : d.holdFigureReal!), period) : copy.settingsSpendRuleHoldUnanswered]
    : []
  // U10's second read (A-W1 fork (a)): a budget whose lines do not vary by year has one figure for its lines, its essential
  // lines and its extras in every year while everyone is living (`spendStyleFigures.ts`), so the rule's dollars can be
  // given; this year's own share where the shell's run has it (the all-retired route); the trigger's distance from the
  // steady market where the start is worked out.
  const level = oneFigure ? null : levelBudgetOf(d.budget)
  const now = !working && startRateNow !== undefined ? startRateNow : undefined
  // What this year's starting share leaves out: the shell's, off the year's own row; before that row lands, the plan's entries.
  const oneTime = oneTimeNow ?? oneYearCostsIn(d, d.startCalendarYear)
  const nowText = now === undefined ? null : (now * 100).toFixed(1)
  // Each share test's reading by start (U10's small read, L-H4): the box's multiple and its gap with the start worked out;
  // a typed start scales both lines by typed ÷ own, so on the all-retired route the scaled multiple and its gap, and on a
  // plan still working (each future's own scale) the line's move in words. The box's multiple never prints on a typed start.
  const start = typeof g.startingRate === 'number' ? g.startingRate : ('calculated' as const)
  // A move whose age the first person is already at or past never comes while they are living (U11's A5): said after that
  // move's line, in the Living drawer's own words under its age box (`spendStyleAgePast`), naming the move and, where the
  // second person's own age is past it too, that it never comes at all (U11 round 2, S1). Each person's own age against
  // the move's: the view never works out who is left.
  const ageNow = d.people[0]?.currentAge
  const otherAge = d.people[1]?.currentAge
  const agePast = (moves: boolean, move: 'cut' | 'raise', age: number): string[] =>
    moves && ageNow !== undefined && ageNow >= age
      ? [d.forOne !== undefined ? slots.settingsAgePastOne(move, ageNow, d.startCalendarYear, aged !== undefined) : slots.spendStyleAgePast(move, first.label, first.you, ageNow, second.mid, second.possessive, otherAge !== undefined && otherAge >= age ? otherAge : null, d.startCalendarYear, aged !== undefined)]
      : []
  const settingsLines: string[] = gPlan
    ? [
        g.cutSize > 0
          ? slots.settingsSpendRuleCut(
              first.label,
              first.you,
              g.cutBeforeAge,
              pctOf(g.cutSize),
              pctOf(g.cutTriggerShare),
              triggerReadingOf('cut', g.cutTriggerShare, start, now, working, false, aged),
              level === null ? null : cutDollarsOf(level, g.cutSize, couple),
              care,
            )
          : copy.settingsSpendRuleNoCut,
        ...agePast(g.cutSize > 0, 'cut', g.cutBeforeAge),
        g.raiseSize > 0
          ? slots.settingsSpendRuleRaise(
              first.label,
              first.you,
              g.raiseBeforeAge,
              pctOf(g.raiseSize),
              pctOf(g.raiseTriggerShare),
              triggerReadingOf('raise', g.raiseTriggerShare, start, now, working, false, aged),
              // The level line with its start (A-W5): a typed start's own figure, else this year's own share; a plan still
              // working starts in each future's own year, so no figure (today's multiple stands).
              // A typed start is exact; its line "about" only where the box's grain moved it (U11 round 2, S3).
              typeof g.startingRate === 'number'
                ? levelOfTyped(g.raiseTriggerShare, g.startingRate)
                : now !== undefined && nowText !== null
                  ? { line: ((1 - g.raiseTriggerShare) * now * 100).toFixed(1), lineAbout: true, start: nowText, startAbout: true }
                  : null,
              // A raise's dollars from the full lines (U10's small read, L-W2), the cut's own basis.
              level === null ? null : { lines: dollars(level.lines), raise: dollars(g.raiseSize * level.lines), couple },
              care,
            )
          : copy.settingsSpendRuleNoRaise,
        ...agePast(g.raiseSize > 0, 'raise', g.raiseBeforeAge),
        ...(couple ? [slots.settingsSpendRuleAgesPass(first.pronoun, second.mid, second.possessive)] : []),
        slots.settingsSpendRuleRepeat(),
        g.skipInflationAfterLoss ? slots.settingsSpendRuleSkipOn() : copy.settingsSpendRuleSkipOff,
        typeof g.startingRate === 'number'
          ? // Beside the typed share, the plan's own first-year share where one exists (measured ruling 2, b9-100): on the
            // all-retired route only, where every future starts in this year at the same share (but for a long-term care
            // cost charged in the first year: `care`); then what the first year's
            // check does at the typed share (A-H6), naming only the moves that can come in that year (U11 round 2, S2).
            slots.settingsSpendRuleStartTyped(pctOf(g.startingRate), nowText, firstCheckOf(now, g.startingRate, g.cutTriggerShare, g.raiseTriggerShare, movesOpen(d, g)), movesOpen(d, g), care, working || oneTime.length > 0, aged)
          : working
            ? copy.settingsSpendRuleStartWorking
            : slots.settingsSpendRuleStartRetired(nowText, care, oneTime, aged),
      ]
    : [slots.settingsSpendRuleLimits(pctOf(fc.lowerShare), pctOf(fc.upperShare), limitDollars(d, fc, oneFigure, holdAnswered, period, couple, level))]
  // A lower limit of 0 (U10's second read, chair row 2): the rule can only raise spending. Since U10's small read (L-H3 fork
  // (a)) it sits right after the scope line, above "not free", whose case (a higher count from spending less) never occurs
  // at 0, naming its own 0% there (`settingsSpendRuleLowerZero`).
  const lowerZero = !gPlan && fc.lowerShare === 0 ? [slots.settingsSpendRuleLowerZero(rule)] : []
  const neverAsks = !oneFigure
    ? slots.settingsSpendRuleNeverAsksBudget(rule, couple, level === null ? null : formatMoney(Math.round(level.essentials)), essentialsStepDown(d.budget, d.survivorSpendingRatio))
    : holdAnswered
      ? // A blank medical card steps the medical folded into the figure down too (U10's small read, L-H1).
        slots.settingsSpendRuleNeverAsksHold(rule, couple ? pctOf(d.survivorSpendingRatio) : null, d.health.oopMedicalAnnual === undefined)
      : slots.settingsSpendRuleNeverAsksUnanswered(rule)
  const own: SettingsRow = {
    seat: 'spending-rule',
    name: copy.settingsSpendRuleName,
    values: [rule, ...holdValue],
    group: 'spending-style',
    // The order a reader meets (U10's walk, A-L1 and §5): where the rule shows and that it is not free; what it does, what
    // its "steady market" means (U10's second read, A-W2 (1): right after its first use, as the drawer has it) and the
    // plan's own settings; that a future can still run out (the essentials' line ends on it) and what ends its moves (the
    // as-entered run-out year); then the rest.
    lines: [
      slots.settingsSpendRuleShown(rule, findsDate),
      ...lowerZero,
      slots.settingsSpendRuleNotFree(rule, findsDate),
      gPlan ? slots.settingsSpendRuleGuardrailsDoes() : copy.settingsSpendRuleFloorCeilingDoes,
      copy.spendStyleSteady,
      ...settingsLines,
      neverAsks,
      slots.settingsSpendRuleEnds(style.style, gPlan && g.skipInflationAfterLoss),
      // The year after a run-out's U11 (KTD10): what a year after a future's run-out pays for living and what is left out,
      // right after the line that says the future counts as run out.
      slots.settingsSpendRuleAfterRunOut(rule),
      slots.settingsSpendRuleLivingOnly(oneFigure),
      ...(oneFigure ? [slots.settingsSpendRuleFolded(style.style)] : []),
      slots.settingsSpendRuleStarts(working),
      slots.settingsSpendRuleSteady(style.style),
      copy.settingsSpendRuleLegend,
    ],
    // The door under the box (U10's second read, A-L3): the page's intro promises a button under each setting, and after
    // this row's lines it sat some fourteen paragraphs down.
    doorFirst: true,
    ...door(true, { kind: 'drawer', target: { kind: 'living' }, label: copy.settingsSpendRuleDoor }),
  }

  // ── Row 2: how B9 reads Guardrails ──
  const guardrails: SettingsRow = {
    seat: 'spending-rule-guardrails',
    name: slots.settingsSpendRuleGuardrailsName(!gPlan),
    values: [],
    group: 'spending-style',
    // Both reading rows closed (U10's walk, A-L1: five of five seats); the other rule's with its always-shown sentence.
    fold: gPlan ? { open: false } : { open: false, note: slots.settingsSpendRuleOtherNote(styleName('guardrails')) },
    lines: [
      ...(gPlan
        ? []
        : [
            slots.settingsSpendRuleGuardrailsDoes(),
            slots.settingsSpendRuleGuardrailsDefaults(
              g.cutBeforeAge,
              pctOf(g.cutSize),
              pctOf(g.cutTriggerShare),
              g.raiseBeforeAge,
              pctOf(g.raiseSize),
              pctOf(g.raiseTriggerShare),
              g.skipInflationAfterLoss,
            ),
            ...(couple ? [slots.settingsSpendRuleAgesPass(first.pronoun, second.mid, second.possessive)] : []),
          ]),
      copy.settingsSpendRuleGuardrailsByYear,
      measured(copy.settingsSpendRuleGuardrailsByYearM),
      slots.settingsSpendRuleCheck(),
      copy.settingsSpendRuleLaterYears,
      measured(copy.settingsSpendRuleLaterYearsM),
      copy.settingsSpendRuleIncome,
      copy.settingsSpendRuleStartShare,
      measured(copy.settingsSpendRuleStartShareM),
      slots.settingsSpendRuleTypedShare(),
      copy.settingsSpendRuleDrawCounts,
      measured(copy.settingsSpendRuleDrawCountsM),
      copy.settingsSpendRuleLoss,
      measured(copy.settingsSpendRuleLossM),
      measured(copy.settingsSpendRuleNeverMadeUpM),
      copy.settingsSpendRuleCovered,
      ...(couple
        ? [
            slots.settingsSpendRuleRestart(g.skipInflationAfterLoss),
            copy.settingsSpendRuleRestartDiffers,
            measured(copy.settingsSpendRuleRestartM),
            // The other thing that changes once one of you is on your own: whose age the check reads. The sentence that says
            // so is row 1's on a Guardrails plan, so its measure sits with the restart's, never under the covered years.
            measured(slots.settingsSpendRuleAgesCoupleM(first.possessive)),
          ]
        : []),
    ],
  }

  // ── Row 3: how B9 reads Floor and Ceiling (the order 3.1, 3.2, 3.8, 3.4, 3.6, 3.7) ──
  const defaultRatio = appDefaultEraFor(CURRENT_APP_DEFAULT_VERSION)!.survivorSpendingRatio
  const floorCeiling: SettingsRow = {
    seat: 'spending-rule-floor-ceiling',
    name: slots.settingsSpendRuleFloorCeilingName(gPlan),
    values: [],
    group: 'spending-style',
    fold: gPlan ? { open: false, note: slots.settingsSpendRuleOtherNote(styleName('floor-and-ceiling')) } : { open: false },
    lines: [
      ...(gPlan ? [copy.settingsSpendRuleFloorCeilingDoes] : []),
      slots.settingsSpendRuleLimitsEach(low, high, gPlan, oneFigure ? (couple ? 'couple' : 'one') : null),
      measured(copy.settingsSpendRuleLevelLimitsM),
      copy.settingsSpendRuleBetweenLimits,
      ...(couple
        ? [
            oneFigure
              ? slots.settingsSpendRuleAloneLeastHold(low, pctOf(d.survivorSpendingRatio), d.survivorSpendingRatio === defaultRatio, String(Math.round(lowShare * d.survivorSpendingRatio * 100)))
              : slots.settingsSpendRuleAloneLeastBudget(low, !gPlan),
            copy.settingsSpendRuleNoRestart,
          ]
        : []),
    ],
  }
  return [own, ...(gPlan ? [guardrails, floorCeiling] : [floorCeiling, guardrails])]
}

/** Floor and Ceiling's limits in dollars for row 1 (U10's walk, A-W5): on a one-figure plan from the draft, in the period
 *  the spending is typed in, with the hold figure named on whichever side of the lower limit it sits (U10's second read,
 *  A-H3 (1); none at a lower share of 0, where no cut comes); on a budget whose lines do not vary by year (`level`, A-W1
 *  fork (a)), on its lines by the year, with its essential lines where they sit; "about" only where rounding moved a
 *  figure (A-W7 fork (a)). Null on a budget whose lines vary by year (one pair of dollars would be wrong) and where the
 *  plan has no spending figure. */
function limitDollars(
  d: ScenarioDraft,
  fc: FloorCeilingStyleV15,
  oneFigure: boolean,
  holdAnswered: boolean,
  period: 'month' | 'year',
  couple: boolean,
  level: LevelBudget | null,
): Parameters<typeof slots.settingsSpendRuleLimits>[2] {
  const canCut = fc.lowerShare > 0
  if (!oneFigure) {
    if (level === null) return null
    const b = floorCeilingBudgetDollars(level, fc.lowerShare, fc.upperShare)
    if (b === null) return null
    const [low, high] = [wholeDollars(b.low), wholeDollars(b.high)]
    const medical = d.health.oopMedicalAnnual
    return {
      low: low.text,
      high: high.text,
      about: !(low.exact && high.exact),
      period: 'year',
      couple,
      hold: null,
      lines: {
        total: dollars(level.lines),
        medical: medical !== undefined && medical > 0 ? dollars(medical) : null,
        essentials: canCut && b.essentials !== null ? { dollars: dollars(level.essentials), above: b.essentials === 'above' } : null,
      },
    }
  }
  if (d.annualSpendingReal === undefined) return null
  const f = floorCeilingDollars(d.annualSpendingReal, d.health.oopMedicalAnnual, fc.lowerShare, fc.upperShare, holdAnswered ? d.holdFigureReal : undefined)
  if (f === null) return null
  const inPeriod = (v: number) => wholeDollars(period === 'month' ? v / 12 : v)
  const [low, high] = [inPeriod(f.low), inPeriod(f.high)]
  const hold = f.holdAbove !== null ? { dollars: inPeriod(f.holdAbove).text, above: true } : canCut && f.holdBelow !== null ? { dollars: inPeriod(f.holdBelow).text, above: false } : null
  return { low: low.text, high: high.text, about: !(low.exact && high.exact), period, couple, hold, lines: null }
}

/** Guardrails' cut in dollars on a budget whose lines do not vary by year (A-W1 fork (a)): a cut of `size` from the full
 *  lines (`ruleDelta`, `(m − 1) × L` from `m` = 1), and the extras where that is more than they hold (the settle bounds a
 *  cut at the landing year's essentials share, so the first cut then takes the extras alone). */
function cutDollarsOf(level: LevelBudget, size: number, couple: boolean): { readonly lines: string; readonly cut: string; readonly couple: boolean; readonly extras: string | null } {
  const cut = size * level.lines
  return { lines: dollars(level.lines), cut: dollars(cut), couple, extras: Math.round(cut * 100) > Math.round(level.extras * 100) ? dollars(level.extras) : null }
}

/** Which of Guardrails' moves can come at the first year's check (A-H6; U11 round 2, S2): each has a size, and the first
 *  person is under that move's age then (`guardrailsDue` reads `ruleRailAge`, the first person's age in the start year,
 *  which on the all-retired route is this year; ages only rise, so one past it now is past it then on any route). An age
 *  not known judges by the size alone. */
function movesOpen(d: ScenarioDraft, g: GuardrailsStyleV15): { readonly cut: boolean; readonly raise: boolean } {
  const age = d.people[0]?.currentAge
  return { cut: g.cutSize > 0 && (age === undefined || age < g.cutBeforeAge), raise: g.raiseSize > 0 && (age === undefined || age < g.raiseBeforeAge) }
}

/** A typed start's level line (A-W5; U11 round 2, S3): `(1 − trigger) × typed`, at the box's grain. The typed share is
 *  exact; the line is "about" only where that grain moved it (0.8 × 10.06% = 8.048%, shown "about 8.05"). */
function levelOfTyped(raiseTrigger: number, typed: number): { readonly line: string; readonly lineAbout: boolean; readonly start: string; readonly startAbout: boolean } {
  const line = (1 - raiseTrigger) * typed
  return { line: pctOf(line), lineAbout: snapPercentToShown(line) !== line, start: pctOf(typed), startAbout: false }
}
