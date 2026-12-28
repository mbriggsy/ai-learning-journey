/**
 * The edit-and-re-save DECISION as a pure seam (insight 048 — IntakeApp's render path is not
 * drivable in jsdom, so the honesty-critical state machine lives here, planted-fail tested).
 *
 * This retires the U8-review finding ②'s interim sticky-`saved` guard. The old shape had ONE
 * boolean and ONE save path (the firstSave ceremony), so a saved-then-edited plan either
 * re-offered the ceremony — which `firstSave` refuses with 'not-locked', mapped to a lying
 * "Saving didn't finish. Try again." — or hid the edit behind a stale badge. The machine below
 * makes both dead-ends UNREPRESENTABLE: once a vault exists (`persist.kind !== 'unsaved'`) the
 * derived view can never be 'first', so the ceremony is unreachable; and 'clean' is not a
 * sticky flag but a LIVE comparison of the current answer against what is actually on disk.
 *
 * DIRTY IS COMPUTED, NEVER TRACKED: both scenarios come out of `scenarioFromDraft` (which
 * round-trips the codec) and are compared on `scenarioIdentity` — the scenario MINUS the
 * `savedAt` wall-time stamp (P3·U13: scenarioFromDraft stamps a fresh epoch-day per encode,
 * so a raw compare would read an untouched session as dirty the day after its save — the
 * badge would lie about mouse activity, the exact thing this machine exists to never do).
 * An edit that changes nothing, or is edited back, reads clean — the badge tells the truth
 * about the DISK, not about mouse activity. That law holds from the 'save-failed' state
 * too: editing back to the on-disk answer clears the failure alert (nothing is unfinished
 * once the disk matches — alarm-when-fine is a lie in the safe direction, still a lie). One
 * refusal is never cleared that way: after `saveErrorPlanChanged` the disk holds ANOTHER plan.
 *
 * THE COMPARE IS KEY-ORDER-INSENSITIVE (U17·S3, correcting this header's own old claim). It
 * used to read `JSON.stringify(scenarioIdentity(a)) === JSON.stringify(scenarioIdentity(b))`,
 * justified here by *"decodeScenario builds every object."* IT DOES NOT: `scenarioCodec.ts`'s current
 * arm (the v3 field checks) is a validated PASS-THROUGH CAST of `JSON.parse`'s output — the codec constructs nothing,
 * and the key order it "guarantees" is really `JSON.parse` preserving the source text's order,
 * which nothing pins. Worse, one operand is already re-ordered in practice: `IntakeApp`'s
 * persist-seed reconstruction destructures `savedAt` off and re-appends it, moving that key to
 * LAST on the disk side only (it survives today solely because `scenarioIdentity` then strips
 * that very key). A future field-order change in `encodeScenario` would silently flip an
 * untouched session to a permanently-dirty badge. So the DEPENDENCY is gone rather than
 * documented: `scenarioIdentityKey` (model.ts) canonicalizes with SORTED object keys — while
 * keeping ARRAY order, because a real people/budget/drawdown reorder MUST still read dirty.
 */
import { canonicalIdentityToken, scenarioIdentityKey, type CurrentScenario } from '@shared/model'
import { newestBalanceDay, oldestBalanceDay } from '@store/balanceDates'
import { balancesSaveYear, epochDayToCalendarYear } from '@store/staleness'
import type { SaveReady } from './scenarioFromDraft'
import type { ResaveCopyKey } from './unlockCopy'

/** What is on disk, as IntakeApp tracks it. `scenario` is always the LAST COMMITTED model
 *  (during 'saving' and after 'save-failed' the disk still holds the previous commit). */
export type PersistState =
  | { readonly kind: 'unsaved' }
  | { readonly kind: 'saved'; readonly scenario: CurrentScenario }
  | { readonly kind: 'saving'; readonly scenario: CurrentScenario }
  | { readonly kind: 'save-failed'; readonly scenario: CurrentScenario; readonly errorKey: ResaveCopyKey }

/** The Result screen's save slot, handler-free (IntakeApp attaches the callbacks). */
export type ResultSaveView =
  | { readonly kind: 'none' } // not persistable (incomplete answer) — no claim either way
  | { readonly kind: 'first' } // no vault yet — the firstSave ceremony CTA
  | { readonly kind: 'clean' } // disk matches the current answer — the saved badge
  | { readonly kind: 'dirty' } // disk is BEHIND the current answer — the re-save CTA
  | { readonly kind: 'saving' } // update write in flight
  | { readonly kind: 'failed'; readonly errorKey: ResaveCopyKey } // last re-save refused — alert + retry

/** Disk-identity on everything EXCEPT the wall-time stamp, compared on the CANONICAL key (the
 *  ONE shared normalizer — model.ts `scenarioIdentityKey`, which wraps the same
 *  `scenarioIdentity` the round-trip guard uses). Two scenarios with identical content in a
 *  different key order are the SAME answer and must read clean; a nested VALUE difference — or a
 *  reordered people/budget/drawdown ARRAY — must still read dirty. See the header. */
const sameScenario = (a: CurrentScenario, b: CurrentScenario): boolean =>
  scenarioIdentityKey(a) === scenarioIdentityKey(b)

/**
 * THE UNSAVED-WORK GUARD's one decision (2026-09-03 — the 2026-08-20 walk's "couple's own data"
 * finding, the honest half): would a reload lose typed work? Disk-derived like everything else here
 * (DIRTY IS COMPUTED, NEVER TRACKED). With NO vault the question is whether the
 * draft has moved from what a reload brings back (the caller compares identity keys); with a
 * vault a reload recovers `persist.scenario` — the LAST COMMITTED model — so the question is whether
 * the current answer differs from it (the badge's own `sameScenario`, so the dialog and the badge can
 * never disagree) OR is not even complete (hydrate refuses a non-ready model, so a later !ready can
 * only be an edit). NEVER the view kinds above: 'none' hides readOnly AND !ready, both of which can
 * be real unsaved typing. readOnly is not special-cased — the typing is lost either way, so the
 * dialog tells the truth. The guard WARNS (the browser's own dialog) and writes nothing. Before the
 * first Save the setup is kept as it is typed (`setupKeeper.ts`, 2026-12-19), so the caller passes a
 * moved draft only until the browser has it.
 */
export function unsavedWorkPending(
  persist: PersistState,
  ready: SaveReady,
  draftMovedFromBaseline: boolean,
): boolean {
  switch (persist.kind) {
    case 'unsaved':
      return draftMovedFromBaseline
    case 'save-failed':
      // After `saveErrorPlanChanged` another plan is stored here, and this tab holds the only copy of
      // its own: a reload always drops it, so the leave guard stays up whatever the draft reads.
      if (persist.errorKey === 'saveErrorPlanChanged') return true
      return !ready.ready || !sameScenario(ready.scenario, persist.scenario)
    case 'saving':
    case 'saved':
      // These, and every other refused save, carry the LAST COMMITTED model: during an in-flight
      // re-save the disk still holds the previous commit (so the guard stays up until the write
      // lands), and after a refused one it never moved. An edit back to the disk reads clean.
      return !ready.ready || !sameScenario(ready.scenario, persist.scenario)
    default: {
      const _exhaustive: never = persist
      throw new Error(`unsavedWorkPending: unmapped persist state ${String(_exhaustive)}`)
    }
  }
}

export function deriveResultSave(persist: PersistState, ready: SaveReady, readOnly = false): ResultSaveView {
  // A READ-ONLY session (a 2nd tab holds the writer — captured ONCE at unlock, session.ts) has no
  // functioning save surface: `session.save()` REFUSES (not-writable → "reload to edit"), so a
  // 'dirty' CTA here is the same lying dead-end the edit-and-re-save machine exists to retire, and a
  // 'clean' badge would claim a save THIS tab never made. Make no claim at all — App's standing
  // View-only banner is the whole disclosure. This overrides every disk state, so an edit in a
  // read-only session can NEVER derive the dirty CTA (the U8-review read-only-verdict fix).
  if (readOnly) return { kind: 'none' }
  // An incomplete answer can't be compared OR saved: make no claim (never a stale "Saved"
  // badge over an answer that no longer matches the disk, never a CTA that can't build a
  // scenario). The intact vault is untouched; completing the answer re-derives honestly.
  if (!ready.ready) return { kind: 'none' }
  switch (persist.kind) {
    case 'unsaved':
      return { kind: 'first' }
    case 'saving':
      return { kind: 'saving' }
    case 'save-failed':
      // An edit BACK to what is on disk clears the failure honestly: `persist.scenario` is
      // provably the on-disk model (session.save installs it only on {ok:true}), so a matching
      // answer has nothing unfinished to report — keeping the alert would be alarm-when-fine
      // (ultramode 2026-07-02). A STILL-different draft stays 'failed': its retry IS the CTA,
      // so surfacing 'dirty' there would just duplicate the affordance under a vaguer label.
      // After `saveErrorPlanChanged` the disk holds another plan, so no edit makes "Saved" true again.
      return persist.errorKey !== 'saveErrorPlanChanged' && sameScenario(ready.scenario, persist.scenario)
        ? { kind: 'clean' }
        : { kind: 'failed', errorKey: persist.errorKey }
    case 'saved':
      return sameScenario(ready.scenario, persist.scenario)
        ? { kind: 'clean' }
        : { kind: 'dirty' }
    default: {
      const _exhaustive: never = persist
      throw new Error(`deriveResultSave: unmapped persist state ${String(_exhaustive)}`)
    }
  }
}

/**
 * THE PERSIST SEED for a decrypt-on-return hydrate — ONE producer, called by IntakeApp.
 *
 * WHAT IT DOES. `scenarioFromDraft` re-stamps a FRESH `savedAt` on every encode, but
 * `PersistState.scenario`'s contract is "the LAST COMMITTED model", and `agedBalancesYearFor`
 * (below) reads its `savedAt` as the year the household's numbers were ENTERED. Seeding the fresh
 * stamp silently killed the aged-balances clause on every hydrated vault (review 2026-07-10). So
 * the normalized scenario supplies every field EXCEPT the stamp, and the DISK's own `savedAt` is
 * re-attached — or, for a legacy vault that has none, omitted entirely (suppression over
 * fabrication; `agedBalancesYearFor` already treats an absent stamp as "make no claim").
 *
 * WHY IT IS EXPORTED RATHER THAN INLINE IN THE COMPONENT. It used to be four lines inside
 * `IntakeApp.tsx`, and the test that claimed to exercise it RE-TYPED those four lines under a
 * comment saying it matched. That is this repo's named landmine verbatim — *"a copy of a
 * producer's arithmetic under a comment claiming it matches IS NOT A PIN"* — and it is what cost
 * stage S0 a failed verification (a `+ 3` planted in the component left 1096 tests green). The
 * reconstruction lives here, at the persistence seam (insight 048: the honesty-critical decisions
 * come out of the un-drivable render path into a pure, planted-fail-testable module), and the test
 * calls THIS. Calling it from a test still proves only the FUNCTION — a SOURCE-BIND arm on the
 * consumer (`draftFromScenario.test.ts`) is what proves IntakeApp still calls it (insights
 * 032/081).
 *
 * The key ORDER this produces differs from the normalized scenario's (`savedAt` moves to last).
 * That is harmless BY CONSTRUCTION, not by luck: the dirty compare goes through
 * `scenarioIdentityKey`, which sorts keys — see the header.
 */
export function persistSeedFor(normalized: CurrentScenario, diskSavedAt: number | undefined): CurrentScenario {
  const { savedAt: _freshStamp, ...diskIdentity } = normalized
  return diskSavedAt !== undefined ? { ...diskIdentity, savedAt: diskSavedAt } : diskIdentity
}

/**
 * The aged-balances clause's HONEST year: the year the OLDEST balance on screen was entered, where that is an earlier
 * calendar year than today's. Each balance carries its own date since schema version 29 (`balanceAsOf`,
 * `src/store/balanceDates.ts`), and only entering a balance moves it, so the claim holds through any other edit and any
 * save. Before that the year was the save's own `savedAt`, read only while the plan had no unsaved edit: saving another
 * card made old balances read as new, and any edit hid the line.
 *
 * NEVER `startCalendarYear`: the plan's first year is not when a balance was entered. A balance with no date SUPPRESSES
 * rather than fabricates: a save from before `savedAt` existed, which `draftFromScenario` has nothing to date it by, and
 * a balance entered in a setup before schema version 29 and picked up in that setup's own year. A plan never saved is read
 * the same way as a saved one: a setup kept in the browser and picked up in a later year is moved to that year with last
 * year's balances in it, each dated in the year it was entered (`movedToYear`, `planMove.ts`), and this line says so. The same year (today's year less the oldest's is under 1) is not aged and stays quiet.
 */
export function agedBalancesYearFor(draft: Pick<CurrentScenario, 'enteredAccounts'>, todayEpochDay: number): number | undefined {
  const oldest = oldestBalanceDay(draft.enteredAccounts)
  if (oldest === undefined) return undefined
  const year = epochDayToCalendarYear(oldest)
  return epochDayToCalendarYear(todayEpochDay) - year >= 1 ? year : undefined
}

/** One account whose balance was entered in an earlier calendar year than today's: where it sits in the plan, and the year. */
export interface OldBalance {
  readonly index: number
  readonly year: number
}

/** Every account whose balance was entered in an earlier calendar year, in the plan's order: what the line beside the
 *  answer names (`composeStaleLines`). Empty wherever `agedBalancesYearFor` is quiet for the same plan. */
export function oldBalancesOf(draft: Pick<CurrentScenario, 'enteredAccounts'>, todayEpochDay: number): readonly OldBalance[] {
  const wallYear = epochDayToCalendarYear(todayEpochDay)
  return draft.enteredAccounts.flatMap((a, index) => {
    if (a.valueToday === undefined || a.balanceAsOf === undefined) return []
    const year = epochDayToCalendarYear(a.balanceAsOf)
    return wallYear - year >= 1 ? [{ index, year }] : []
  })
}

/**
 * Gap 5's R15 and R17 frame: the calendar year the account balances ON SCREEN were entered, and whether that is now.
 * An inheritance or gift dated in or before that year may already sit in those balances, so it counts twice (the
 * card's and drawer's flag, R17's question in the drawer).
 *
 * - Never saved: undefined. The drawers read the draft's own rule (`balancesSaveYear`) and treat the balances as entered
 *   now, since they are this session's (or, on the stepper's Income step, not entered yet).
 * - Saved, and the balances carry their dates (schema version 29): the year of the NEWEST one on screen, and it was
 *   entered now when it is newer than any the last save holds. The dates move only when a balance is entered
 *   (`src/store/balanceDates.ts`), so a deposit or a mix edited this session no longer reads as balances entered now.
 * - Saved, with no date on any balance (a save from before `savedAt` existed): the old rule. Balances unchanged since the
 *   save read the last commit's year (`balancesSaveYear` over `persist.scenario`, the LAST COMMITTED model; the draft's own
 *   `savedAt` is its load-time stamp, which a re-save never refreshes); balances changed this session read TODAY's year,
 *   entered now. The yearly update re-enters balances that may already hold this year's money, and reading the last
 *   save's year there would leave it unflagged and counted twice until a Save (round 1 of the gift half's review).
 */
export interface BalancesYear {
  readonly year: number
  /** The balances on screen were entered this session: R17 asks in the present tense, and the in-year flag names no year. */
  readonly enteredNow: boolean
}

/** The accounts as the old rule compares them: an account's name is left out, and whether its deposits are shown by the
 *  month or deducted on a tax return (none of them re-enters a balance), and the dates themselves (this rule is for plans that have none). */
const balancesToken = (d: Pick<CurrentScenario, 'enteredAccounts'>): string =>
  canonicalIdentityToken(d.enteredAccounts.map(({ name: _name, depositPeriod: _shown, depositDeducted: _deducted, balanceAsOf: _day, pastBalances: _past, ...account }) => account))

export function balancesYearFor(
  persist: PersistState,
  draft: Pick<CurrentScenario, 'enteredAccounts'>,
  todayEpochDay: number,
): BalancesYear | undefined {
  if (persist.kind === 'unsaved') return undefined
  const newest = newestBalanceDay(draft.enteredAccounts)
  if (newest !== undefined) {
    const saved = newestBalanceDay(persist.scenario.enteredAccounts)
    return { year: epochDayToCalendarYear(newest), enteredNow: saved === undefined || newest > saved }
  }
  return balancesToken(draft) === balancesToken(persist.scenario)
    ? { year: balancesSaveYear(persist.scenario), enteredNow: false }
    : { year: epochDayToCalendarYear(todayEpochDay), enteredNow: true }
}

/** The year the balances on screen were entered: the handed-down frame's (`balancesYearFor`), else the draft's own reading
 *  of the same rule (`balancesSaveYear`: its newest balance's date, else its `savedAt`, else its first year). The one clock
 *  the one-time drawers, the Profile cards and every `applyBundle` host read (the one-time what-if plan's KTD4); it lives
 *  here, beside the frame it reads, so the Shell and the workbench never import a profile drawer module. */
export const oneTimeSaveYear = (
  d: Pick<CurrentScenario, 'savedAt' | 'startCalendarYear'> & { readonly enteredAccounts?: CurrentScenario['enteredAccounts'] },
  handed: BalancesYear | undefined,
): number => handed?.year ?? balancesSaveYear(d)
