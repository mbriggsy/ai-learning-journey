/**
 * src/ui/shell/staleLines.ts: what the StaleBanner says on the figured pages (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC4 "Interim homes"; section 4.0's disclosure map). Pure. The old answer page carried these three in its hero; RC4
 * moved each to the StaleBanner above Snapshot and Probability, unchanged in what it says (fix round 1 of the milestone-1
 * review put it above Cash Flows too; round 3 gave it the aged line there as well, since that page's row-one line names
 * the build year and claims nothing about the balances):
 * - the staleness note (P3·U13: a rules clock fired at unlock), with build 2's moved left over as its clause where a
 *   rules line hosts it (`composeReentry` decided the host once; insight 101: one cause, one line);
 * - the what-if rules line (b9-cloud-29): the shown answer ran under "If the bigger discount returns", applied through
 *   Action items, so every figure here assumes subsidy rules that are not law (the rosy side: current law's smaller
 *   discount is the cautious case, insight 172). Its door is Settings' (the tray at the subsidy row), named for current
 *   law, where the tab can write. The caller reads the COMMITTED answer's draft, never the one being edited (insight
 *   088), and only where the rules can touch the plan (`marketplaceDiscountApplies`, the tray row's own gate);
 * - the passed-stop line (the typed ages' T7): a stop they entered was in a year before the plan's first, so the run has that person
 *   stopped on its first January 1, with no pay. Its door is the Retirement age drawer's, where the tab can write;
 * - the later-stop line (the separate-stops build's U4): someone keeps working after the first stop, so every stop year on
 *   the pages is the first stop and reads better alone than the plan is. It names no year, so it holds beside any run;
 * - the 59½ line: the plan leaves retirement accounts alone before then, so a future can run out with money still held;
 * - the marketplace price list is past due (his sit-down's note 26): the plan reads B9's prices and the next list should be
 *   out. No door: a B9 session updates it, and there is nothing for him to do here;
 * - the aged-balances line (a balance was entered in an earlier calendar year, `agedBalancesYearFor`): the one year where
 *   every balance is that old, else each old balance by its account's name with its year, up to three, then a count. Its door is the balances drawer,
 *   where the tab can write;
 * - the ONE standing line (`composeAnswerNotes`: W stale first, then the typed-below line, then the moved left over),
 *   its door opening the working-years drawer over the page (RC13b; plan 4.0's map), drawn only where
 *   the tab can save (a read-only tab reads the fact alone: the composer drops the seat and the parts' `door`).
 * Each cause names its own lead and door label (insight 147), moved here from the deleted date hero.
 */
import type { AnswerNotes, StandingNoteCause } from '../answerNotes'
import type { AssumptionLandingSeat } from '../assumptionRegistry'
import { WORKING_COST_ACT_COPY, copy, slots, type CopyKey } from '../copy'
import type { NoteParts } from '../noteParts'
import { anyUnder60, laterStopFor, typedStopsFor } from '@intake/laterStop'
import { overdueMarketplaceYear } from '@intake/marketplaceFigures'
import { formatMoney } from '@intake/moneyFormat'
import type { ScenarioDraft } from '@store/memoryModel'
import { oldBalancesOf } from '../resultSave'
import { accountName } from '../screens/investment/investmentView'
import { lastToStop } from '../screens/profile/stopWords'
import { showsCashBefore } from '../workbench/cashBefore'
import { tablePerson } from '../workbench/tableRun'

/** Each cause's lead and door label, exhaustive (insight 147): W's line never borrows the left over's words, nor the
 *  reverse, and its door is the act's own. The typed-below line has no digit-free lead (its first sentence names the
 *  answer and both figures itself), so `null`. */
export const STANDING_DOOR_COPY: Readonly<Record<StandingNoteCause, { readonly lead: CopyKey | null; readonly cta: CopyKey }>> = {
  'w-stale-update': { lead: 'stalenessPayCheckNote', cta: WORKING_COST_ACT_COPY.update.resultDoor },
  'w-stale-confirm-or-change': { lead: 'stalenessPayCheckNote', cta: WORKING_COST_ACT_COPY.confirmOrChange.resultDoor },
  'w-typed-below': { lead: null, cta: WORKING_COST_ACT_COPY.update.resultDoor },
  'left-over-moved': { lead: 'stalenessLeftOverNote', cta: 'stalenessLeftOverCta' },
}

export type StaleLine =
  | { readonly kind: 'staleness'; readonly text: string }
  | { readonly kind: 'rules'; readonly text: string; readonly door?: { readonly label: string } }
  | { readonly kind: 'stop-passed'; readonly text: string; readonly door?: { readonly label: string } }
  | { readonly kind: 'later-stop'; readonly text: string }
  | { readonly kind: 'hold'; readonly text: string }
  | { readonly kind: 'prices'; readonly text: string }
  | { readonly kind: 'aged'; readonly text: string; readonly door?: { readonly label: string } }
  | { readonly kind: 'cash'; readonly text: string; readonly door: { readonly label: string } }
  | {
      readonly kind: 'standing'
      readonly cause: StandingNoteCause
      /** The line's parts, its opening carrying the cause's lead. */
      readonly parts: NoteParts
      /** The door into the panel at the cause's seat; absent on a read-only tab. */
      readonly door?: { readonly label: string; readonly seat: AssumptionLandingSeat }
    }

/** The most old balances the line names: past it, a count, and Net Worth shows each date. */
const NAMED_AT_MOST = 3

/** The aged-balances line's words, read on the shown answer's own accounts: one year for the whole plan where every dated
 *  balance is old and shares it, else each old one by name. `year` is the composer's own (`agedBalancesYearFor`), which
 *  speaks alone where the shown answer's draft or the day isn't in hand. */
function agedWords(year: number, plan: ScenarioDraft | undefined, todayEpochDay: number | undefined): string {
  const old = plan === undefined || todayEpochDay === undefined ? [] : oldBalancesOf(plan, todayEpochDay)
  if (plan === undefined || old.length === 0) return slots.staleAgedBalances(year)
  const dated = plan.enteredAccounts.filter((a) => a.valueToday !== undefined && a.balanceAsOf !== undefined).length
  if (old.length === dated && old.every((o) => o.year === old[0]!.year)) return slots.staleAgedBalances(old[0]!.year)
  if (old.length > NAMED_AT_MOST) return slots.staleAgedBalancesCount(old.length)
  return slots.staleAgedBalancesNamed(old.map((o) => ({ name: accountName(plan, plan.enteredAccounts[o.index]!), year: o.year })))
}

/** The cash build's line, above Snapshot alone and last: a plan that is shown its answer both ways (`showsCashBefore`), with
 *  the door to the page that shows it. It leaves with its own commit once the change is old news. */
export function cashLine(plan: ScenarioDraft): readonly StaleLine[] {
  if (!showsCashBefore(plan)) return []
  // With stops entered there is no date to move: the odds do, as for a retired plan.
  const working = plan.people.some((p) => p.workStatus === 'working') && typedStopsFor(plan) === undefined
  return [{ kind: 'cash', text: working ? copy.staleCashDate : copy.staleCashOdds, door: { label: working ? copy.staleCashDoorDate : copy.staleCashDoorOdds } }]
}

/** The StaleBanner's lines for the shown answer, in order. `canReconfirm`: the tab can write, so the aged line carries
 *  the balances drawer's door. `rules`: the shown answer ran under the bigger discount's what-if rules (absent: current law), its
 *  `door` true where the tab can write. `plan`: the shown answer's own draft (never the one being edited, insight 088).
 *  `todayEpochDay`: the page's day, which the price list's due date and each balance's date are read against. */
export function composeStaleLines(
  notes: AnswerNotes,
  canReconfirm: boolean,
  rules?: { readonly door: boolean },
  plan?: ScenarioDraft,
  todayEpochDay?: number,
): readonly StaleLine[] {
  const out: StaleLine[] = []
  if (notes.stalenessNote) {
    out.push({ kind: 'staleness', text: notes.stalenessClause === undefined ? copy.stalenessHeroNote : `${copy.stalenessHeroNote} ${notes.stalenessClause}` })
  }
  if (rules !== undefined) {
    out.push({ kind: 'rules', text: copy.staleRulesWhatIf, ...(rules.door ? { door: { label: copy.staleRulesWhatIfDoor } } : {}) })
  }
  const passed = plan === undefined ? [] : (typedStopsFor(plan)?.passed ?? [])
  if (plan !== undefined && passed.length > 0) {
    const who = passed.map((i) => tablePerson(plan, i, 0, 0).label)
    out.push({ kind: 'stop-passed', text: slots.staleStopPassed(who), ...(canReconfirm ? { door: { label: copy.staleStopPassedDoor } } : {}) })
  }
  const later = plan === undefined ? undefined : laterStopFor(plan)
  if (plan !== undefined && later !== undefined) {
    const pay = later.payReal === undefined ? null : formatMoney(Math.round(later.payReal))
    const who = tablePerson(plan, later.personIndex, 0, 0)
    const last = lastToStop(plan)
    // With stops entered it names the later one's month, never a count of years.
    if (last !== undefined) out.push({ kind: 'later-stop', text: slots.staleLastStop(who.label, who.you, pay, last.until, later.spendingStarts === 'first-stop', passed.length > 0) })
    else out.push({ kind: 'later-stop', text: (later.spendingStarts === 'first-stop' ? slots.staleLaterStopSpending : slots.staleLaterStop)(who.label, later.years, pay) })
  }
  if (plan?.retirementAccountsHeld === true && anyUnder60(plan)) out.push({ kind: 'hold', text: copy.staleRetirementHold })
  const overdue = plan === undefined || todayEpochDay === undefined ? null : overdueMarketplaceYear(plan, todayEpochDay)
  if (overdue !== null) out.push({ kind: 'prices', text: slots.marketplacePricesOverdue(overdue) })
  if (notes.agedBalancesYear !== undefined) {
    out.push({ kind: 'aged', text: agedWords(notes.agedBalancesYear, plan, todayEpochDay), ...(canReconfirm ? { door: { label: copy.bandPremiseReconfirmCta } } : {}) })
  }
  const standing = notes.standing
  if (standing !== undefined) {
    const lead = STANDING_DOOR_COPY[standing.cause].lead
    const parts: NoteParts = { ...standing.parts, opening: lead === null ? standing.parts.opening : `${copy[lead]} ${standing.parts.opening}` }
    out.push({
      kind: 'standing',
      cause: standing.cause,
      parts,
      ...(standing.seat !== undefined ? { door: { label: copy[STANDING_DOOR_COPY[standing.cause].cta], seat: standing.seat } } : {}),
    })
  }
  return out
}
