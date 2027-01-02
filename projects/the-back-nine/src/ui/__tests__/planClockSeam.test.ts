import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { offsetHasPassed, agedLadderMarks, curveMarks } from '@viz/curveMarks'
import { deriveDateBandAnnotations, deriveSpineBandAnnotations, planClockAnchor, rothPlanStartFor } from '../bandAnnotations'
import { agedBalancesYearFor, type PersistState } from '../resultSave'
import { scenarioFromDraft } from '../scenarioFromDraft'
import { DEV_SEEDS } from '../devSeeds'
import { copy, slots } from '../copy'
import type { DateTrackOutcome } from '@shared/model'

/**
 * THE PLAN-CLOCK SEAM (Act-4 · U17 §S0, council wf_f4ced3c8-2f6) — the seam that chooses WHICH
 * clock the entire aged surface speaks, and the ONE predicate that decides whether a plan
 * stop-year has already gone by.
 *
 * WHY THIS FILE EXISTS. Two structural gaps, both verified before it was written:
 *
 *  1. The "has this offset passed?" test was RE-TYPED in three places (`curveMarks.ts`'s ladder
 *     filter, `FuckOffDate.tsx`'s crown-arrived withdraw, `dateTradeoff.ts`'s offer filter).
 *     Insight 099 is literal here — the ladder got the guard and the band was the unguarded
 *     sibling. One exported predicate now governs all of them, and the source-bind battery below
 *     reds if either spec-named consumer re-types an inline compare.
 *
 *  2. The clock itself was named `elapsedPlanYears` and read as "years since your save" — but it
 *     is derived from `startCalendarYear`, the BUILD year, written once and untouched by every
 *     re-save. Nothing asserted the seam: `Result.test.tsx` carries ZERO references to
 *     `startCalendarYear`, `savedAt`, or the clock, and every aged fixture ages BOTH clocks
 *     together (`devSeeds.ts` doctorStaleVault moves `savedAt` −760d AND `startCalendarYear` −2y,
 *     deliberately, for save-moment coherence), so the divergence could never surface. That is
 *     insight 073's class exactly: a fixture that moves two clocks in lockstep cannot witness a
 *     bug that lives in their difference. The RE-SAVER arm below is the witness it lacked.
 *     (Since Act 6's RC0 the Result's mint lives in `answerNotes.ts`'s `composeAnswerNotes`; the RESULT arm binds both.)
 */

// ── the seam's own re-saver fixture: fresh save, OLD plan ────────────────────────────────────
const day = (y: number, m: number, d: number): number => Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
const TODAY = day(2026, 7, 24)
const WALL_YEAR = 2026
const BUILT_YEAR = 2024

/** The household U17 §S0.3 names: they BUILT the plan in 2024 and re-saved it FIVE MINUTES AGO.
 *  Their plan clock is 2 (the band re-bases); their balances are today's (no aged-balances
 *  clause). Every shipped aged fixture makes these two agree — this one deliberately splits
 *  them, which is the whole point. */
function reSaver(): PersistState {
  const ready = scenarioFromDraft(DEV_SEEDS.retired)
  if (!ready.ready) throw new Error('DEV_SEEDS.retired should be a ready draft')
  return {
    kind: 'saved',
    scenario: { ...ready.scenario, startCalendarYear: BUILT_YEAR, savedAt: TODAY },
  }
}

/** The saved plan's accounts as a reopen holds them: each balance dated its own save day (`draftFromScenario`). */
const reopened = (persist: PersistState) => {
  if (persist.kind === 'unsaved') throw new Error('fixture should hold a scenario')
  const { savedAt, enteredAccounts } = persist.scenario
  return { enteredAccounts: enteredAccounts.map((a) => ({ ...a, ...(savedAt !== undefined ? { balanceAsOf: savedAt } : {}) })) }
}
/**
 * THE SHIPPED MINT — not a copy of it.
 *
 * This helper used to re-type `Math.max(0, WALL_YEAR - startCalendarYear)` under a comment
 * claiming it matched `Result.tsx`. The U17 §S0 verifier planted `+ 3` in the component and
 * 1096 tests stayed green: the seam the whole stage exists to guard was still unasserted,
 * because a comment is not a bind (insight 032) and a re-derived producer forks (insight 081).
 * It now calls the ONE exported mint the component calls.
 */
const anchorFor = (scenario: { readonly startCalendarYear: number }) =>
  planClockAnchor(scenario.startCalendarYear, WALL_YEAR)

describe('U17 §S0.3 — the RE-SAVER: a fresh save over an old plan', () => {
  it('the band year-0 marker names the BUILD YEAR and claims nothing about the save, while the aged-balances clause is simultaneously ABSENT', () => {
    const persist = reSaver()
    if (persist.kind !== 'saved') throw new Error('fixture should be a saved persist state')
    const anchor = anchorFor(persist.scenario)
    expect(anchor.yearsSincePlanBuilt).toBe(2) // the PLAN is two years old…

    const yearZero = deriveSpineBandAnnotations(66, 64, 30, anchor)[0]!
    expect(yearZero.id).toBe('built')
    expect(yearZero.label).toBe(copy.bandClockBuiltLabel)
    // The BUILD year is NAMED, in-sentence (never left for the reader to derive from the ages).
    expect(yearZero.description).toBe(slots.bandClockBuiltDesc(BUILT_YEAR, 66, 64))
    expect(yearZero.description).toContain(String(BUILT_YEAR))
    // …and NOTHING on that column claims to be the save. This household saved minutes ago; the
    // old 'Your save' / "When you saved this" wording was flatly false for them AND contradicted
    // the fresh "Saved in this browser" badge sitting on the same screen.
    expect(yearZero.label).not.toMatch(/save/i)
    expect(yearZero.description).not.toMatch(/save/i)

    // The OTHER half of the same breath: the save is FRESH, so the balances-vintage clause makes
    // no claim at all. The two rails now disagree correctly — that disagreement is the fixture.
    expect(agedBalancesYearFor(reopened(persist), TODAY)).toBeUndefined()
  })

  it('the DATE route tells the same household the same story (both derivers, one label law)', () => {
    const persist = reSaver()
    if (persist.kind !== 'saved') throw new Error('fixture should be a saved persist state')
    const yearZero = deriveDateBandAnnotations(58, 59, 4, 40, anchorFor(persist.scenario))[0]!
    expect(yearZero.id).toBe('built')
    expect(yearZero.label).toBe(copy.bandClockBuiltLabel)
    expect(yearZero.description).toBe(slots.bandClockBuiltDesc(BUILT_YEAR, 58, 59))
    expect(yearZero.description).not.toMatch(/save/i)
  })

  it('the MIRROR household (built AND saved two years ago) still gets its aged-balances clause — the rename never silenced a true claim', () => {
    // Non-vacuity (burned/070): the arm above passes trivially if agedBalancesYearFor were
    // broken to always suppress. Same plan clock, an OLD save — the clause fires.
    const ready = scenarioFromDraft(DEV_SEEDS.retired)
    if (!ready.ready) throw new Error('DEV_SEEDS.retired should be a ready draft')
    const oldSaver: PersistState = {
      kind: 'saved',
      scenario: { ...ready.scenario, startCalendarYear: BUILT_YEAR, savedAt: day(2024, 6, 1) },
    }
    expect(agedBalancesYearFor(reopened(oldSaver), TODAY)).toBe(BUILT_YEAR)
    // …and this household's band year-0 marker is IDENTICAL to the re-saver's: the CHART reads
    // the plan clock, the CLAUSE reads the save clock, and neither borrows the other's. Two
    // households whose saves are two years apart get the same axis, because their PLANS are the
    // same age — which is exactly the fact that column states.
    const persist = reSaver()
    if (persist.kind !== 'saved') throw new Error('fixture should be a saved persist state')
    expect(deriveSpineBandAnnotations(66, 64, 30, anchorFor(oldSaver.scenario))[0]).toEqual(
      deriveSpineBandAnnotations(66, 64, 30, anchorFor(persist.scenario))[0],
    )
  })
})

describe('U17 §S0.1 — ONE exported arrived predicate, consumed (never re-typed)', () => {
  const read = (rel: string): string => readFileSync(resolve(__dirname, rel), 'utf8')

  it('is STRICT: a stop-year equal to the plan clock is TODAY, not history', () => {
    expect(offsetHasPassed(1, 2)).toBe(true) // last year — gone
    expect(offsetHasPassed(2, 2)).toBe(false) // today — still a choice ("stopping today")
    expect(offsetHasPassed(3, 2)).toBe(false) // next year
    expect(offsetHasPassed(0, 0)).toBe(false) // the fresh identity: nothing has ever passed
  })

  it('the LADDER consumes it — one export, no inline compare in the filter (a re-typed compare reds this)', () => {
    const src = read('../../viz/curveMarks.ts')
    expect((src.match(/export function offsetHasPassed/g) ?? []).length, 'exactly ONE export').toBe(1)
    expect(src, 'the ladder filter calls the predicate').toMatch(
      /\.filter\(\(m\) => !offsetHasPassed\(m\.planOffsetYears, yearsSincePlanBuilt\)\)/,
    )
    const filterLine = src.split('\n').find((l) => l.includes('.filter((m) =>')) ?? ''
    expect(filterLine, 'never a re-typed inline compare').not.toMatch(/planOffsetYears\s*[<>]=?/)
  })

  it('the strategy surface consumes the ONE mint — the notes composer and Tax Strategies’ composer call it; none re-types the plan-clock arithmetic', () => {
    // THE MUTANT THIS KILLS, verbatim from the U17 §S0 verifier: `... - startCalendarYear + 3`
    // planted in the component left 1096 tests green, because the seam test had copied the
    // arithmetic instead of binding to it. Calling `planClockAnchor` from this file is only half
    // the fix — it proves the FUNCTION is right, never that the CALLER still calls it. This
    // arm is the other half.
    //
    // RE-BOUND IN ACT 6's RC0 (the source-bind moves with the call, never dies with the file): the mint moved
    // out of `Result.tsx` into `composeAnswerNotes` (`answerNotes.ts`), which takes the wall year from its
    // caller; `Result.tsx` reads that year through the ONE local-calendar chain and takes the anchor from the
    // composer. So the bind is three-sided: the composer mints with the build year and the wall year it is
    // handed; Result hands it the chain's year and keeps no mint of its own; neither re-types a subtraction.
    // (`answerNotes.test.ts` pins the composer's anchor behaviourally, a plan built in 2024 opened in 2026.)
    // RE-BOUND AGAIN IN ACT 6's RC8: `Result.tsx` is deleted, and the strategy surface's composer
    // (`screens/tax/strategiesView.ts`, the winner's conversion start) mints through the shared producer off the build
    // year and the wall year the shell hands it (read through the ONE chain below), never a subtraction of its own.
    // RE-BOUND 2026-12-23 (a saved plan can move to a later year): the composer mints through `answerPlanClock`, which
    // reads the first year of the plan the ANSWER was worked out for and calls the one mint.
    const notes = read('../answerNotes.ts')
    expect(notes, 'the mint is imported, not re-declared').toMatch(
      /import \{ answerPlanClock, type BandPlanClockAnchor \} from '\.\/bandAnnotations'/,
    )
    expect(notes, 'the anchor is minted by the shared producer, off the answer and the handed wall year').toMatch(
      /answerPlanClock\(snapshot, wallCalendarYear\)/,
    )
    expect(read('../bandAnnotations.ts'), 'the answer’s clock is the one mint, over the answer’s own plan').toMatch(
      /const answered = answer\.kind === 'headline' \|\| answer\.kind === 'date' \? answer\.draft : draft\s[\s\S]{0,120}planClockAnchor\(answered\.startCalendarYear, wallCalendarYear\)/,
    )
    const src = read('../screens/tax/strategiesView.ts')
    expect(src, 'the mint is imported, not re-declared').toMatch(/import \{ answerPlanClock, planClockAnchor \} from '\.\.\/\.\.\/bandAnnotations'/)
    expect(src, 'Tax Strategies mints through the shared producer, off the build year and the handed wall year').toMatch(
      /planClockAnchor\((?:snapshot\.)?draft\.startCalendarYear, input\.wallCalendarYear\)/,
    )
    // Since RC4 the shell hosts the figured pages: it hands the composer the chain's year too, and keeps no mint.
    const shell = read('../shell/Shell.tsx')
    expect(shell, 'the shell reads the wall year through the ONE local-calendar chain').toMatch(
      /wallCalendarYear = epochDayToCalendarYear\(currentEpochDay\(\)\)/,
    )
    expect(shell, 'the shell hands the composer that year').toMatch(/composeAnswerNotes\(snapshot, \{[^}]*wallCalendarYear[^}]*\}\)/)
    expect(shell, 'the shell keeps no plan-clock subtraction of its own').not.toMatch(/-\s*(?:[\w$.]+\.)?startCalendarYear/)
    // The member path must be admitted or the negative can never fire: the code spells it
    // `snapshot.draft.startCalendarYear` and carries NO bare identifier — the U17 §S0 refactor
    // deleted the local binding this regex was originally shaped against (`102416af^` had
    // `const startCalendarYear = snapshot.draft.startCalendarYear`). So the realistic mutant,
    // `… - snapshot.draft.startCalendarYear + 3`, walked straight past it.
    // Same discipline as the clock arm below, which tolerates its own intervening paren.
    for (const [file, text] of [['answerNotes.ts', notes], ['strategiesView.ts', src]] as const) {
      expect(text, `${file}: never a re-typed subtraction against the build year`).not.toMatch(
        /-\s*(?:[\w$.]+\.)?startCalendarYear/,
      )
    }
  })

  it('the CLOCK ITSELF is LOCAL-calendar — the getTimezoneOffset term IS the invariant, and only a source-bind can hold it', () => {
    // THE MUTANT THIS KILLS: deleting `- now.getTimezoneOffset() * 60_000` from
    // `currentEpochDay` (scenarioFromDraft.ts:62-65), making the basis UTC. Its documented
    // cost is real and dated: "a UTC day here expired budget windows a few hours early every
    // Dec 31 for any household behind UTC" — i.e. it fails for Briggsy's own timezone, on New
    // Year's Eve, silently.
    //
    // ⚑ WHY THIS IS A SOURCE-BIND AND NOT A BEHAVIOURAL ARM — the reason is the whole point.
    // Every fixture in the suite derives TODAY from this same function and compares only
    // relative deltas, so a uniform shift of the basis is invisible to all of them. And a
    // behavioural arm could not rescue it: the mutant's effect is EXACTLY ZERO wherever the
    // local offset is zero, and CI runs UTC. An arm that asserts the returned day would pass
    // on CI under the mutant on every machine that matters — it would be a gate that reports
    // green precisely where it is needed. The text of the line is the only witness that
    // survives a UTC runner.
    const src = read('../scenarioFromDraft.ts')
    expect(src, 'the local-calendar offset is SUBTRACTED — not dropped, not sign-flipped').toMatch(
      /Math\.floor\(\(now\.getTime\(\) - now\.getTimezoneOffset\(\) \* 60_000\) \/ 86_400_000\)/,
    )
    // The negative must tolerate the paren the mutant leaves behind: deleting the offset term
    // yields `Math.floor((now.getTime()) / 86_400_000)`, and a naive /getTime\(\)\s*\/…/ does
    // NOT match that — it would be a negative that can never fire.
    expect(src, 'never a raw UTC epoch-day').not.toMatch(/getTime\(\)\s*\)?\s*\/\s*86_400_000/)
    expect((src.match(/new Date\(\)/g) ?? []).length, 'exactly ONE clock read in this module').toBe(1)
  })

  it('the crown-arrived withdraw consumes the SAME export — never its own compare', () => {
    // RE-BOUND AT ACT 6's RC4 (the source-bind moves with the call): the date hero and its ladder left with the old
    // answer page; the Odds by stop year chart (`probabilityView.ts`'s `oddsChartView`) withdraws the crown's word on
    // a passed crown through the same predicate.
    const src = read('../screens/retirement/probabilityView.ts')
    expect(src, 'the predicate is imported from the ladder module, not re-declared').toMatch(
      /import \{[^}]*offsetHasPassed[^}]*\} from '@viz\/curveMarks'/,
    )
    expect(src, 'the withdraw calls the predicate').toMatch(
      /const marked = markedOffset\(hero\)\s+const crownPassed = marked !== null && offsetHasPassed\(marked, planClockYears\)/,
    )
    // The exact shipped drift this kills: `heroTrack.offsetYears < elapsedYears`, re-typed
    // beside a ladder that had already been given the guard (insight 099).
    expect(src, 'never a re-typed inline compare').not.toMatch(/offsetYears\s*[<>]=?\s*(years|elapsed)/)
  })

  it('the TRADEOFF offer filter consumes it too — the third re-typing, found during the build', () => {
    // The spec's §S0.1 enumerated two call sites; the builder found a third carrying the same
    // arithmetic (`r.offsetYears - elapsedYears < 0`) and re-pointed it. Left unasserted it is
    // exactly the unguarded sibling this unit exists to kill (insight 099) — the guard on two of
    // three consumers protects neither of the others.
    const src = read('../dateTradeoff.ts')
    expect(src, 'the predicate is imported, not re-declared').toMatch(
      /import \{[^}]*offsetHasPassed[^}]*\} from '@viz\/curveMarks'/,
    )
    expect(src, 'the offer filter calls the predicate').toMatch(
      /offsetHasPassed\(r\.offsetYears, yearsSincePlanBuilt\)/,
    )
    expect(src, 'never a re-typed inline compare against the plan clock').not.toMatch(
      /offsetYears\s*-\s*(years|elapsed)\w*\s*[<>]=?/,
    )
  })

  it('the Roth echo start rides the SAME predicate + the anchor arithmetic, in ONE producer (U17 §S1)', () => {
    // Behavior: the calendar year is the anchor's build year + the sim-year-0 offset —
    // wall-time-stable (the sentence never changes as time passes) — and `passed` is the strict
    // §S0.1 arrived test, so a start in the current wall year is upcoming, never history.
    const fresh = planClockAnchor(2026, 2026)
    expect(rothPlanStartFor(fresh, 2)).toEqual({ year: 2028, passed: false })
    expect(rothPlanStartFor(fresh, 0)).toEqual({ year: 2026, passed: false })
    const aged = planClockAnchor(2024, 2026) // the ?vault=stale shape: plan clock 2
    expect(rothPlanStartFor(aged, 1)).toEqual({ year: 2025, passed: true }) // behind the wall — history
    expect(rothPlanStartFor(aged, 2)).toEqual({ year: 2026, passed: false }) // THIS year — strict boundary
    expect(rothPlanStartFor(aged, 4)).toEqual({ year: 2028, passed: false })
    // A negative offset (a year before the build year) is passed too — the write side leans on
    // this to refuse pre-build starts through the ONE predicate, no second compare.
    expect(rothPlanStartFor(fresh, -6)).toEqual({ year: 2020, passed: true })
  })

  it('BOTH echo render sites consume the ONE start producer — never re-typed year arithmetic (U17 §S1)', () => {
    // The §S0 lesson applied forward: the slot speaking (year, passed) proves nothing about the
    // CALLERS — a render site could re-type `startCalendarYear + offset` and drift. Bind both.
    const producer = read('../bandAnnotations.ts')
    expect((producer.match(/export function rothPlanStartFor/g) ?? []).length, 'exactly ONE producer').toBe(1)
    expect(producer, 'the producer rides the §S0.1 predicate, not its own compare').toMatch(
      /passed: offsetHasPassed\(startYearOffset, anchor\.yearsSincePlanBuilt\)/,
    )

    // RE-BOUND IN ACT 6's RC18 (the bind moves with the call): the assumption panel's Roth row left; Settings' Roth row
    // (`settingsView.ts`) echoes the plan now.
    const panel = read('../screens/settings/settingsView.ts')
    expect(panel, 'Settings’ Roth row derives through the producer').toMatch(/rothPlanStartFor\(anchor, s\.startYearOffset\)/)
    // ⚠️ THIS WAS `/rothPlanEcho\([^)]*startYearOffset/` and could never fire: `[^)]*` halts at
    // the `)` of `formatMoney(...)`, which is argument ONE, so arguments 2+ — exactly where a
    // raw offset or a re-typed year sum would be handed in — were unreachable by it. An
    // occurrence count over the same source is both simpler and stronger: the row reads the
    // raw offset EXACTLY once, at the producer call, so any second
    // read — handed to the echo, or re-summed against the anchor — reds regardless of argument
    // position or nesting depth.
    expect(
      (panel.match(/startYearOffset/g) ?? []).length,
      'Settings reads the raw offset EXACTLY once — at the producer call; never handed to the echo, never re-summed',
    ).toBe(1)

    // RE-BOUND IN ACT 6's RC4b (the bind moves with the call): the Roth sheet (`RothLever.tsx`) left; the write side
    // that refuses a passed first year is now the Action Items tray's Roth row (`trayView.ts`'s `rothCommit`), which
    // turns the typed calendar year into the offset once and asks the ONE producer whether it has passed.
    const tray = read('../screens/retirement/trayView.ts')
    expect(tray, 'the tray’s past refusal rides the producer, so the §S0.1 predicate').toMatch(/rothPlanStartFor\(anchor, startYearOffset\)\.passed/)
    expect(tray, 'the tray never re-types a compare against the plan clock').not.toMatch(/yearsSincePlanBuilt/)
    expect((tray.match(/startYearOffset = fields\.startYear! - draftStartCalendarYear/g) ?? []).length, 'the year → offset turn happens once').toBe(1)
  })

  it('the two consumers AGREE at the boundary by construction (the behavioral half of the bind)', () => {
    // Same track, same clock: at crown == plan clock the ladder keeps a mark at display 0 AND
    // the withdraw predicate reads false — the pair that `FuckOffDate.test.tsx:212-216` pins on
    // the rendered surface, asserted here at the seam so a future split is caught upstream.
    const track: DateTrackOutcome = {
      kind: 'confirmed-date',
      offsetYears: 4,
      grade: { quantizedLowerBound: 0.9, survivalFraction: 0.93, marginAboveBar: 0.05 },
      nonMonotoneOffsets: [],
      curve: [0, 2, 4, 6].map((offsetYears) => ({
        offsetYears,
        quantizedLowerBound: offsetYears >= 4 ? 0.9 : 0.8,
        survivalFraction: offsetYears >= 4 ? 0.93 : 0.83,
        clears: offsetYears >= 4,
      })),
    }
    expect(offsetHasPassed(track.offsetYears, 4)).toBe(false)
    expect(agedLadderMarks(curveMarks(track), 4).some((m) => m.offsetYears === 0 && m.isCrown)).toBe(true)
    // one year later the crown is history on BOTH rails at once
    expect(offsetHasPassed(track.offsetYears, 5)).toBe(true)
    expect(agedLadderMarks(curveMarks(track), 5).some((m) => m.isCrown)).toBe(false)
  })
})

describe('U17 §S6 — the aged premise and the Today tick must not contradict each other', () => {
  /*
   * S6 Card 4, cold-read live on `?vault=datearrived`. Both premise arms used to end "Where today
   * sits on it / Where you sit now is UNDETERMINED" — a claim about the HORIZONTAL position — while
   * the very same frame draws that position, labels it `bandClockTodayLabel` ("Today"), prints the
   * ages beneath it, and hands AT the name "Today — ages 63 and 63". One sentence, three channels
   * against it.
   *
   * WHY THIS ARM HAD TO BE WRITTEN RATHER THAN ASSUMED: every existing consumer renders THROUGH the
   * slot — `FuckOffDate.test.tsx:331,336`, `ConfidenceStatement.test.tsx:743,735`,
   * `copyGuard.test.ts:761-762` all call `slots.bandAgedPremise*(...)` and compare to its own
   * output. They follow ANY reword silently, in both directions. Without the arm below, the §S6 fix
   * passes green and so does a future revert of it — the wording would be pinned by nothing at all.
   *
   * THE FAILURE DIRECTION IS THE ROSY ONE, which is why this is a correctness arm and not taste:
   * readers took the sentence for a bug, trusted the labelled tick, and read the modeled elapsed
   * years as LIVED HISTORY — precisely the misreading the premise exists to prevent.
   */
  const arms = [
    ['bandAgedPremiseSaved', slots.bandAgedPremiseSaved(2024)],
    ['bandAgedPremiseFresh', slots.bandAgedPremiseFresh(2020)],
  ] as const

  it.each(arms)('%s does not call the CALENDAR POSITION undetermined — the axis labels it', (_name, sentence) => {
    // The old formulations, and the family they belong to: any "where <subject> sit(s)" reading
    // points at the x-axis. A reverting author reaches for exactly these words.
    expect(sentence).not.toMatch(/where\s+(today|you)\b[^.]*\bsits?\b/i)
    expect(sentence).not.toMatch(/where you sit\b/i)
  })

  it.each(arms)('%s names the BALANCES, against today’s, as what the chart cannot show', (_name, sentence) => {
    // The section's own intent comment: only the fan's WIDTH is conservative, its LOCATION is
    // unknown — and location means the VERTICAL axis, the dollars a household actually stands on.
    expect(sentence).toMatch(/\bbalances\b/i)
    expect(sentence).toMatch(/\btoday’s\b/i)
  })

  it('the contradiction is REAL — the Today label the premise must not contest still ships', () => {
    // The other half of the pair. If this ever goes away the premise wording is no longer the
    // constraint it is here — and losing the wall clock is itself the U13/§S0 defect (once
    // `bandAnnotations.ts:58-63`, which left with the old band), which `e2e/rc-screens.spec.ts`'s aged-return fan arm
    // (`?vault=stale`, `?vault=datestale`) forbids by name: `copy.bandClockTodayLabel` among the fan's moments. Asserting it
    // here keeps the two halves from drifting apart silently in either direction.
    expect(copy.bandClockTodayLabel).toBe('Today')
  })
})
