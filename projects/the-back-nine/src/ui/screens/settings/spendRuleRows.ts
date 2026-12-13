/**
 * src/ui/screens/settings/spendRuleRows.ts: the methodology seat for a plan's spending style (gap 9's U9, part B; R24).
 * Three hand-built rows (the one-time-money row's shape), shown exactly when the plan holds a style:
 *  - `spending-rule`: what the plan's own rule does to this household, its settings read from the draft as sentences
 *    after the sentence that defines their words; its only measured figures are the steady market's (1.9);
 *  - `spending-rule-guardrails` and `spending-rule-floor-ceiling`: how B9 reads each rule, and what B9 measured where it
 *    tried another reading. Both show (a what-if can try the other one, and R24 asks for both), the plan's own rule's
 *    row first, the other's name saying it is the other spending style; the other rule's settings are its defaults'.
 * Every paragraph is one entry of `lines`. A measured paragraph follows its reading at once ("The other way, measured:"
 * or "Measured:"). The words are the lead's (`seat-words-v3.md`, b9-98); every SETTING is read here, every MEASURED
 * figure is a fixed fact typed in the copy (`docs/decisions/spending-rule-measure.md`).
 */
import type { FloorCeilingStyleV15, GuardrailsStyleV15 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { appDefaultEraFor, CURRENT_APP_DEFAULT_VERSION } from '@shared/appDefaults'
import { budgetGoverns } from '@budget/budgetModel'
import { isDateRoute } from '@intake/intakeMap'
import { formatMoney, formatPercent } from '@intake/moneyFormat'
import { holdFigureAnswered } from '@intake/spendingStyle'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { copy, slots } from '../../copy'
import { styleName } from '../../spendingStyleName'
import { tablePerson } from '../../workbench/tableRun'
import type { SettingsDoor, SettingsLine, SettingsRow } from './settingsView'

/** A share as the page prints it, a whole percent or its tenth ("20", "4.4"). */
const pctOf = (fraction: number): string => formatPercent(fraction)
/** A trigger as a plain multiple of the savings share (1.2, 0.8), never a float tail. */
const times = (n: number): string => String(Math.round(n * 10_000) / 10_000)
const dollars = (n: number): string => formatMoney(Math.round(n))
/** A measured paragraph: typed so on its entry (drawn in the page's quieter line style), never read off its words. */
const measured = (text: string): SettingsLine => ({ text, tone: 'measured' })

/** The three rows for a plan that holds a style, else none. `door` is the page's own door rule (no door read-only). */
export function spendRuleRows(d: ScenarioDraft, door: (can: boolean, value: SettingsDoor) => { readonly door?: SettingsDoor }): SettingsRow[] {
  const style = d.spendingStyle
  if (style === undefined) return []
  const gPlan = style.style === 'guardrails'
  const rule = styleName(style.style)
  const oneFigure = !budgetGoverns(d.budget)
  const couple = d.people.length > 1
  const working = isDateRoute(d)
  const first = tablePerson(d, 0, 0, 0)
  const second = tablePerson(d, 1, 0, 0)
  // The settings each row speaks for: the plan's own for its rule, the defaults' one home for the other.
  const g: GuardrailsStyleV15 = style.style === 'guardrails' ? style : guardrailsAtDefaults()
  const fc: FloorCeilingStyleV15 = style.style === 'floor-and-ceiling' ? style : floorCeilingAtDefaults()
  const low = Math.round(100 - fc.lowerShare * 100)
  const high = Math.round(100 + fc.upperShare * 100)
  const holdAnswered = holdFigureAnswered(d.holdFigureReal)

  // ── Row 1: what the plan's own rule does to this household ──
  const period = d.spendEntryPeriod === 'month' ? 'month' : 'year'
  const holdValue = oneFigure
    ? [holdAnswered ? slots.settingsSpendRuleHoldValue(dollars(period === 'month' ? d.holdFigureReal! / 12 : d.holdFigureReal!), period) : copy.settingsSpendRuleHoldUnanswered]
    : []
  const settingsLines: string[] = gPlan
    ? [
        g.cutSize > 0
          ? slots.settingsSpendRuleCut(first.label, first.you, g.cutBeforeAge, pctOf(g.cutSize), pctOf(g.cutTriggerShare), times(1 + g.cutTriggerShare))
          : copy.settingsSpendRuleNoCut,
        g.raiseSize > 0
          ? slots.settingsSpendRuleRaise(first.label, first.you, g.raiseBeforeAge, pctOf(g.raiseSize), pctOf(g.raiseTriggerShare), times(1 - g.raiseTriggerShare))
          : copy.settingsSpendRuleNoRaise,
        ...(couple ? [slots.settingsSpendRuleAgesPass(first.pronoun, second.mid, second.possessive)] : []),
        slots.settingsSpendRuleRepeat(couple),
        g.skipInflationAfterLoss ? slots.settingsSpendRuleSkipOn(oneFigure) : copy.settingsSpendRuleSkipOff,
        typeof g.startingRate === 'number'
          ? slots.settingsSpendRuleStartTyped(pctOf(g.startingRate))
          : working
            ? copy.settingsSpendRuleStartWorking
            : copy.settingsSpendRuleStartRetired,
      ]
    : [slots.settingsSpendRuleLimits(pctOf(fc.lowerShare), pctOf(fc.upperShare))]
  const neverAsks = !oneFigure
    ? slots.settingsSpendRuleNeverAsksBudget(rule, couple)
    : holdAnswered
      ? slots.settingsSpendRuleNeverAsksHold(rule, couple ? pctOf(d.survivorSpendingRatio) : null)
      : slots.settingsSpendRuleNeverAsksUnanswered(rule)
  const own: SettingsRow = {
    seat: 'spending-rule',
    name: copy.settingsSpendRuleName,
    values: [rule, ...holdValue],
    lines: [
      slots.settingsSpendRuleShown(rule),
      slots.settingsSpendRuleNotFree(rule, working),
      gPlan ? slots.settingsSpendRuleGuardrailsDoes(oneFigure, couple, 'row') : copy.settingsSpendRuleFloorCeilingDoes,
      ...settingsLines,
      slots.settingsSpendRuleLivingOnly(oneFigure),
      ...(oneFigure ? [copy.settingsSpendRuleFolded] : []),
      neverAsks,
      slots.settingsSpendRuleStarts(working),
      slots.settingsSpendRuleEnds(style.style, gPlan && g.skipInflationAfterLoss, oneFigure),
      copy.settingsSpendRuleSteady,
      copy.settingsSpendRuleLegend,
    ],
    ...door(true, { kind: 'drawer', target: { kind: 'living' }, label: copy.settingsSpendRuleDoor }),
  }

  // ── Row 2: how B9 reads Guardrails ──
  const guardrails: SettingsRow = {
    seat: 'spending-rule-guardrails',
    name: slots.settingsSpendRuleGuardrailsName(!gPlan),
    values: [],
    // The plan's own rule's row open; the other rule's closed, its always-shown sentence beside it (round 2, the lead's).
    fold: gPlan ? { open: true } : { open: false, note: slots.settingsSpendRuleOtherNote(styleName('guardrails')) },
    lines: [
      ...(gPlan
        ? []
        : [
            `${slots.settingsSpendRuleGuardrailsDoes(oneFigure, couple, 'below')} ${slots.settingsSpendRuleGuardrailsDefaults(
              g.cutBeforeAge,
              pctOf(g.cutSize),
              pctOf(g.cutTriggerShare),
              g.raiseBeforeAge,
              pctOf(g.raiseSize),
              pctOf(g.raiseTriggerShare),
              g.skipInflationAfterLoss,
            )}`,
          ]),
      copy.settingsSpendRuleGuardrailsIntro,
      copy.settingsSpendRuleGuardrailsByYear,
      measured(copy.settingsSpendRuleGuardrailsByYearM),
      slots.settingsSpendRuleCheck(couple, oneFigure, pctOf(g.raiseTriggerShare)),
      copy.settingsSpendRuleLaterYears,
      measured(copy.settingsSpendRuleLaterYearsM),
      copy.settingsSpendRuleIncome,
      copy.settingsSpendRuleStartShare,
      measured(copy.settingsSpendRuleStartShareM),
      slots.settingsSpendRuleTypedShare(couple),
      copy.settingsSpendRuleDrawCounts,
      measured(copy.settingsSpendRuleDrawCountsM),
      copy.settingsSpendRuleLoss,
      measured(copy.settingsSpendRuleLossM),
      copy.settingsSpendRuleNeverMadeUp,
      measured(copy.settingsSpendRuleNeverMadeUpM),
      copy.settingsSpendRuleBothDue,
      measured(copy.settingsSpendRuleBothDueM),
      copy.settingsSpendRuleRepeats,
      measured(copy.settingsSpendRuleRepeatsM),
      copy.settingsSpendRuleCovered,
      measured(copy.settingsSpendRuleCoveredM),
      slots.settingsSpendRuleEssentialsBound(oneFigure),
      measured(copy.settingsSpendRuleEssentialsBoundM),
      ...(couple
        ? [
            slots.settingsSpendRuleAgesCouple(first.mid, first.you, first.possessive, second.mid, second.possessive),
            measured(slots.settingsSpendRuleAgesCoupleM(first.possessive, second.possessive)),
            slots.settingsSpendRuleRestart(g.skipInflationAfterLoss),
            measured(copy.settingsSpendRuleRestartM),
            copy.settingsSpendRuleRestartDiffers,
            measured(copy.settingsSpendRuleRestartDiffersM),
            copy.settingsSpendRuleRestartCost,
          ]
        : [copy.settingsSpendRuleAgesOne]),
      copy.settingsSpendRuleStress,
    ],
  }

  // ── Row 3: how B9 reads Floor and Ceiling (the order 3.1, 3.2, 3.3, 3.8, 3.5, 3.4, 3.6, 3.7) ──
  const defaultRatio = appDefaultEraFor(CURRENT_APP_DEFAULT_VERSION)!.survivorSpendingRatio
  const floorCeiling: SettingsRow = {
    seat: 'spending-rule-floor-ceiling',
    name: slots.settingsSpendRuleFloorCeilingName(gPlan),
    values: [],
    fold: gPlan ? { open: false, note: slots.settingsSpendRuleOtherNote(styleName('floor-and-ceiling')) } : { open: true },
    lines: [
      ...(gPlan ? [copy.settingsSpendRuleFloorCeilingDoes] : []),
      slots.settingsSpendRuleLimitsEach(low, high, gPlan, oneFigure ? (couple ? 'couple' : 'one') : null),
      // The worked dollars from the two limits; the "above your plan" clause only while the level lower limit is.
      slots.settingsSpendRuleExample(dollars((40_000 * low) / 100), dollars((40_000 * high) / 100), dollars((80_000 * low) / 100), dollars((80_000 * high) / 100), (80_000 * low) / 100 > 40_000),
      measured(copy.settingsSpendRuleLevelLimitsM),
      measured(copy.settingsSpendRuleFirstYearM),
      copy.settingsSpendRuleBetweenLimits,
      ...(couple
        ? [
            oneFigure
              ? slots.settingsSpendRuleAloneLeastHold(low, pctOf(d.survivorSpendingRatio), d.survivorSpendingRatio === defaultRatio, String(Math.round(low * d.survivorSpendingRatio)))
              : slots.settingsSpendRuleAloneLeastBudget(low, !gPlan),
            copy.settingsSpendRuleNoRestart,
          ]
        : []),
    ],
  }
  return [own, ...(gPlan ? [guardrails, floorCeiling] : [floorCeiling, guardrails])]
}
