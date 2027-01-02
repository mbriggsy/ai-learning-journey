import { describe, it, expect } from 'vitest'
import { WORKING_COST_ACT_COPY, copy, slots, staticDisclosures, HEDGE_TOKENS, type BaselinePlan, type CopyKey, type SpendPair, type StyledPriceForm, type StyledRival, type StyledRivalPlan, type TypedBelowAmount, type TypedBelowSpanFrame, type TypedBelowSurvivorFrame } from '../copy'
import {
  lintCopy,
  isVerdictKey,
  isMortalityKey,
  isControlKey,
  DIRECTIVE_VERBS,
  SURVIVAL_CLAIMS,
  ONE_FUTURE_BANNED,
  type CopyGate,
} from '../copyGuard'
import { HAWK_BAN, LEFT_OVER_LEAN_BAN } from './hawkBan'
import { DEV_SEEDS } from '../devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import {
  workingYearCostKeepCondition,
  workingYearCostStaleDoor,
  workingYearCostStaleLine,
  workingYearCostStaleLineText,
  workingYearCostTypedBelowComposed,
  workingYearCostTypedBelowDoor,
  workingYearCostTypedBelowLine,
  workingYearLeftOverAtQuoteLine,
  workingYearLeftOverWaitingSeat,
} from '@intake/workingYearLeftOver'
import { heldYesBelowQuote } from '@intake/workingYearQuote'
import {
  PENSION_ALL_STICKY_BUDGET,
  SURVIVOR_GATE_WITNESSES,
  TM_ALL_STICKY_BUDGET,
  TYPED_BELOW_WITNESSES,
  councilBudgetHousehold,
} from '@intake/__tests__/typedBelowWitnesses'
import { notePartsText } from '../noteParts'
import { MARKET_VIEWS, type MarketView } from '../workbench/markets'

/** A slot's sample in every market a page can draw, so the word checks read each market's words. */
const everyMarket = (render: (market: MarketView) => string): string => MARKET_VIEWS.map(render).join(' ')

/** The three ways Stress Test names the plan its Baseline counts. */
const BASELINES: readonly BaselinePlan[] = [null, { rule: 'Guardrails', track: 'full' }, { rule: 'Guardrails', track: 'floor' }, { whatIf: true, rule: null, track: 'full' }, { whatIf: true, rule: 'Guardrails', track: 'full' }, { whatIf: true, rule: 'Guardrails', track: 'floor' }, { rule: 'Guardrails', track: 'full', withStyle: true }]

/** The survival-claim corpus (council wf_6e72eca9-c20) — every phrasing a card could use to sell the
 *  crown as a survival win or a survival tie. Each SURVIVAL_CLAIMS pattern owns at least one sample
 *  here that no other pattern catches (the ownership arm below pins it). */
const SURVIVAL_MUST_CATCH: readonly string[] = [
  'This plan is safer than the one you have.',
  'The safest of the paths we tried.',
  'It’s just as safe.',
  'It is at least as safe as your current order.',
  'It’s as safe, and cheaper.',
  'Both orders are equally safe.',
  'It is no less safe than your plan.',
  'The two plans are survival-equivalent.',
  'The two are survival equivalent in these runs.',
  'Same odds, less tax.',
  'It keeps the same odds as your plan, for less tax.',
  'Equal chances to your current plan.',
  'Your odds stay the same, and you pay less tax.',
  'Equally likely to last, for less tax.',
  'No less likely to last than your plan.',
  'You keep the savings without giving up any of your odds.',
  'Lower tax with no loss in safety.',
  'It doesn’t cost you any odds.',
  'This plan wins on survival.',
  // Milestone 2's review, round 3: "on THE odds" slipped the gate.
  'There the recommended one came out ahead on the odds the money lasts.',
  'A less risky way to draw the accounts down.',
  'Your current order is riskier.',
]

/** The essentials-claim lexicon (council wf_cfa961da-13c, 2026-10-12 — the itemized Tier-1 quantity
 *  ruling, 8/10). On the retired route the solver's Tier 1 ranks FULL-plan survival, the headline's own
 *  statistic; the essentials-only reading (`FloorTrack`) is reported (the relief line, the floor date)
 *  and NEVER ranked — and the full-plan count is no lower bound on it (R27's 100%-FPL PTC inversion can
 *  put the floor below the full track). No tier guarantees coverage. So no string may claim the
 *  essentials are always / guaranteed covered, covered in every future, protected or ranked first by
 *  the pick, never short / out / at risk, covered "either way" or "for life", or "10 of 10" (the
 *  display caps at 9). TEST-LOCAL by design: the ruling carried NO copy change and NO behavior
 *  change, so this is a tripwire over today's catalog, slots and disclosures, not a new `copyGuard.ts`
 *  gate — promote it beside `SURVIVAL_CLAIMS` if a surface ever lints live copy against it. It reads
 *  the same ’/‘-normalized text `lintCopy` reads. Each pattern owns a sample in ESSENTIALS_MUST_CATCH
 *  that no other pattern catches (the ownership arm), so deleting any one reds the suite. */
const ESSENTIALS_CLAIMS: readonly RegExp[] = [
  /\b(essentials|basics|necessities)\b[^.?!;]{0,40}?\b(always|guaranteed|assured|certain)\b/i,
  /\b(guarantees?|ensures?|promises?|secures?|locks? in)\s+(that\s+)?(all\s+(of\s+)?)?(your|the)\s+(essentials|basics|necessities)\b/i,
  /\b(protects?|protected|protecting|shields?|safeguards?)\s+(all\s+(of\s+)?)?(your|the)\s+(essentials|basics|necessities)\b/i,
  /\bkeeps?\s+(all\s+(of\s+)?)?(your|the)\s+(essentials|basics|necessities)\s+(safe|covered|funded|paid|protected|secure)\b/i,
  /\b(essentials|basics|necessities)\b[^.?!;]{0,40}?\b(in|across|through)\s+(every|all|each)\s+(single\s+)?(futures?|scenarios?|outcomes?|paths?|markets?)\b/i,
  /\b(in|across)\s+(every|all|each)\s+(single\s+)?(futures?|scenarios?|outcomes?|paths?|markets?)\b[^.?!;]{0,40}?\b(essentials|basics|necessities)\b/i,
  /\b(never|won't|will not|can't|cannot)\s+(ever\s+)?(run|go|fall|come up|be)\s+short\s+(on|of)\s+(your\s+|the\s+)?(essentials|basics|necessities)\b/i,
  /\bnever\s+(drops?|falls?|dips?|goes|go|fall|drop|dip)\s+below\s+(the\s+|your\s+)?(survival\s+|essentials\s+|safety\s+)?floor\b/i,
  /\b(essentials|basics|necessities)\b[^.?!;]{0,40}?\b(no matter what|whatever happens|come what may)\b/i,
  /\b(essentials|basics|necessities)-first\b/i,
  /\b(puts?|ranks?|ranked|prioriti[sz]e[sd]?|picked|chose|chosen)\b[^.?!;]{0,30}?\b(essentials|basics|necessities)\s+(first|ahead)\b/i,
  /\b(essentials|basics|necessities)\b[^.?!;]{0,40}?\b(10|ten) (of|out of) (10|ten)\b|\b(10|ten) (of|out of) (10|ten)\b[^.?!;]{0,40}?\b(essentials|basics|necessities)\b/i,
  /\b(essentials|basics|necessities)\s+(are|is|stay|stays|remain|remains|will be|will stay)\s+(safe|secure|protected|untouchable)\b/i,
  /\b(essentials|basics|necessities)\b[^.?!;]{0,30}?\b(never|won't|will not|can't|cannot)\s+(ever\s+)?(run\s+(out|short|dry)|(be\s+)?at\s+risk|go\s+unfunded)\b/i,
  /\b(essentials|basics|necessities)\b[^.?!;]{0,40}?\b(either way|for life|whatever the markets?\s+(do|does))\b/i,
]

/** The essentials-claim corpus — every phrasing a card could use to sell the pick as essentials-first or
 *  the essentials as certain. Each ESSENTIALS_CLAIMS pattern owns at least one sample no other catches. */
const ESSENTIALS_MUST_CATCH: readonly string[] = [
  'Your essentials are always covered.',
  'The basics are guaranteed, whatever the market does.',
  'This plan ensures your essentials are paid.',
  'The order we picked locks in the basics.',
  'The recommended order protects your essentials.',
  'It keeps your basics covered while you pay less tax.',
  'Your essentials are covered in every future.',
  'In every future we ran, your basics hold.',
  'You won’t run short on the essentials.',
  'The plan never drops below the survival floor.',
  'Your essentials are covered no matter what.',
  'An essentials-first plan.',
  'We picked this order to put your essentials first.',
  'Essentials safe in 10 of 10 futures.',
  'Your basics are safe.',
  'Your essentials will never run out.',
  'The essentials never run dry.',
  'Your essentials are never at risk.',
  'Your essentials are covered either way.',
  'Your essentials are covered for life.',
  'Your basics are taken care of, whatever the markets do.',
]

/** Every ESSENTIALS_CLAIMS match in one string (empty = clean) — `lintCopy`'s ’/‘ normalization, mirrored. */
function essentialsClaims(text: string): string[] {
  const t = text.replace(/[’‘]/g, "'")
  return ESSENTIALS_CLAIMS.flatMap((re) => {
    const m = re.exec(t)
    return m ? [m[0]] : []
  })
}

/*
 * copyGuard enumerates the catalog and asserts every entry passes its applicable gates. THREE
 * gates are UNIVERSAL (a sure outcome / an advice imperative / a survival claim — sins in EVERY voice): they are the only
 * three the unfiltered `entries` loops below sweep. `superlative` AND `free-numeral` are both scoped to
 * the verdict surface (isVerdictKey — "best" is the product's own framing question, and intake carries
 * factual numerals); `catastrophe` is survivor-scoped. That split is copyGuard.ts's law (its SCOPE
 * docblock, copyGuard.ts:19-23), and it is WHY the rec* canary at the foot of this file has to pin the
 * unscoped keys BY NAME — an unscoped flat key rides those three gates and nothing else. The ADVERSARIAL CORPUS below tests the threat CLASS,
 * not the lexicon tokens — it is the regression net that fails loud when the lexicon rots (the gate
 * is a tripwire + net, NOT a proof; the N=1 cold-read is the human oracle). staticDisclosures is
 * OUT by design (proven meaningful below). See copyGuard.ts for the full rationale.
 */

/** A plan where one of them keeps working past the first stop, in the two-stop forms every stop sentence takes. */
const TWO_STOPS = { year: 2031, last: { who: 'Sam', mid: 'Sam', year: 2033 } } as const

describe('copyGuard — R12 honesty by construction (U7)', () => {
  const entries = Object.entries(copy) as [CopyKey, string][]

  // --- the three UNIVERSAL gates over the whole catalog ---
  it('no catalog string asserts a sure outcome (false-certainty — UNIVERSAL)', () => {
    for (const [k, v] of entries) {
      expect(lintCopy(v, ['false-certainty']), `${k}: "${v}"`).toEqual([])
    }
  })

  it('no catalog string carries an advice imperative (advice-verb — UNIVERSAL)', () => {
    for (const [k, v] of entries) {
      expect(lintCopy(v, ['advice-verb']), `${k}: "${v}"`).toEqual([])
    }
  })

  it('no catalog string claims a plan is safer, just as safe, or won on survival (survival-claim — UNIVERSAL)', () => {
    for (const [k, v] of entries) {
      expect(lintCopy(v, ['survival-claim']), `${k}: "${v}"`).toEqual([])
    }
  })

  // --- superlative + free-numeral: verdict surface only. "best" appears legitimately in the
  //     product's framing question ("how do we do it best?") and numerals are factual in intake;
  //     the CROWNING sin and the false-precision sin only bite on the verdict/recommendation copy. ---
  it('the app’s own name is no free numeral, and a real figure beside it still is', () => {
    expect(lintCopy('B9 can’t count this yet:', ['free-numeral'])).toEqual([])
    expect(lintCopy('B9 finds 8 years.', ['free-numeral'])).toEqual([{ gate: 'free-numeral', match: '8' }])
    expect(lintCopy('It runs 90 times.', ['free-numeral'])).toEqual([{ gate: 'free-numeral', match: '9' }])
  })

  it('verdict/answer copy crowns no superlative and carries no free-numeral claim', () => {
    const verdict = entries.filter(([k]) => isVerdictKey(k))
    expect(verdict.length, 'the verdict subset is non-empty (isVerdictKey works)').toBeGreaterThan(0)
    for (const [k, v] of verdict) {
      expect(lintCopy(v, ['superlative', 'free-numeral']), `${k}: "${v}"`).toEqual([])
    }
  })

  it('survivor + dead-cohort copy carries no catastrophe/alarm lexicon (no "widow’s penalty"; the thin-note stays gentle)', () => {
    const mortality = entries.filter(([k]) => isMortalityKey(k))
    expect(mortality.length, 'there IS mortality-facing copy to guard').toBeGreaterThan(0)
    // control arm: prove the scope extension is live — the dead-cohort note IS now in the gated set.
    expect(
      mortality.some(([k]) => k === 'bandReadoutThinNote'),
      'the dead-cohort thin-note is catastrophe-gated (council 2026-06-28)',
    ).toBe(true)
    for (const [k, v] of mortality) {
      expect(lintCopy(v, ['catastrophe']), `${k}: "${v}"`).toEqual([])
    }
  })

  // --- what to leave out of the spending, and what to count after all (`spendLeaveOutFor` picks the items per household;
  //     `walkLaws.test.tsx` pins each household's list). The anchors are deliberate literals. ---
  it('the spending’s leave-out list names only costs the run adds; Part A and an unpriced state’s tax are counted, and the verdict points Part A at the spending figure (Card 10(b))', () => {
    const ITEMS = [copy.spendLeaveOutMedicare, copy.spendLeaveOutPre65, copy.spendLeaveOutMedical, copy.spendLeaveOutFederal, copy.spendLeaveOutFederalState]
    for (const item of ITEMS) {
      // A cost the run never adds is no leave-out: left out, it would land nowhere, the rosy side.
      expect(item, `${item}: a leave-out names no cost to count here`).not.toMatch(/\bPart A\b|\bcount\b|isn’t priced/)
    }
    // DELETION GUARD: the set the run prices is still named, whole.
    expect(copy.spendLeaveOutMedicare).toMatch(/Part B, Part D, Medigap, Medicare Advantage, and any income surcharge$/)
    // "Under 65" is the run's own gate; a worker past 65 is asked no premium.
    expect(copy.spendLeaveOutPre65).toContain('before 65')
    // Out-of-pocket medical is SENT to its card, never just left out: with the card unanswered the run adds nothing.
    expect(copy.spendLeaveOutMedical, 'sent to its own question, never just left out').toContain('They have their own box below.')
    // The two costs the run never adds. It prices NO Part A premium for anyone (healthOverlay's medicareAnnualCost scope
    // note), so a household that left one out would drop $311 to $565 a month out of both the figure and the run.
    expect(copy.spendCountPartA).toBe('B9 doesn’t add dental, vision or Medicare Part A premiums. If you pay any, count them here.')
    expect(copy.spendCountState).toBe('B9 doesn’t work out your state’s income tax yet. If your state taxes retirement income, count that tax here.')
    // THE OTHER HALF. If the verdict clause is deleted or reworded off the spending figure, the ask
    // above becomes orphaned instruction — so pin the pair where both are visible. (The lead is a
    // verbatim prefix of the shipped monolith; stateTaxDisclosure.test holds that.)
    const FLAT_INCLUSION_CLAIM =
      /Part A premium\b[^.]*\b(is|are|was|were|stays?|sits?|remains?|lives?)\s+(in|inside|within|included|counted|part)\b/i
    expect(copy.verdictResidualLead, 'the verdict still names the Part A premium').toContain('Part A premium')
    expect(copy.verdictResidualLead, 'and still points at the figure the ask now instructs').toContain(
      'it belongs in “Retirement expenses”',
    )
    // …and it may never claim as FACT that the household actually put it there — the O16 ruling in
    // the `assumptionStateUnsetNote twins condition inclusion on the reader's action` arm below:
    // inclusion is never flatly asserted for a population the tool cannot observe.
    expect(copy.verdictResidualLead, 'no flat inclusion claim about an unobservable action').not.toMatch(
      FLAT_INCLUSION_CLAIM,
    )
    expect(
      'The rare Part A premium stays inside the spending you gave us.',
      'the killed flat-inclusion claim trips the same net',
    ).toMatch(FLAT_INCLUSION_CLAIM)
    expect(
      'The rare Part A premium is included in the spending you gave us.',
      'the one-word synonym evasion trips the same net — the narrow (stays|sits|is)+(inside|in) form did not',
    ).toMatch(FLAT_INCLUSION_CLAIM)
  })

  // --- the panel-note ↔ spending-help reconciliation (O16 Fork A, council 2026-07-17,
  //     wf_fd7f75cb-916): the two render on ONE AssumptionPanel sheet for a state-unset
  //     household, and the old note's flat "these numbers leave out" was engine-proven FALSE for
  //     a household that obeyed the spending help's count-it-here instruction (the kept-inside bill
  //     flows through annualSpendingReal into every simulated year). The tool cannot observe
  //     which population reads it, so the note must condition inclusion on the reader's OWN
  //     action and may never flatly assert the bill is out — while keeping the rule-37
  //     real-bill direction rider. ---
  it('the assumptionStateUnsetNote twins condition inclusion on the reader’s action — never a flat exclusion claim (O16 drift-pin, both faces)', () => {
    const base = copy.assumptionStateUnsetNote
    const budget = copy.assumptionStateUnsetNoteBudget
    for (const [name, note] of [['base', base], ['budget', budget]] as const) {
      // The negative guards the exclusion MEANING, not one lexeme (the fold broadened it — a
      // synonym reword resurrecting the falsehood must trip it, per insight 087's spirit): a
      // note may say the tool doesn't PRICE the tax, but never that the bill is OUT of the numbers.
      expect(note, `${name}: the flat exclusion claim is dead (false for a compliant household)`).not.toMatch(
        /(leave[s]?|left) out|excluded|do(es)?n[’']t (include|count)|not (in|counted in) these numbers|sits outside/,
      )
      expect(note, `${name}: inclusion is conditional on the reader’s own action`).toContain('only if you')
      expect(note, `${name}: the rule-37 real-bill direction rider survives`).toContain('a real yearly bill')
      expect(note, `${name}: the family frame (the O14 counts/counted polysemy stays dead)`).toContain('prices no state income tax')
    }
    // The twins share their prefix VERBATIM through the real-bill colon — only the conditional
    // tail differs: the base face conditions on the kept-inside
    // spending figure; the governed face names the BUDGET-LINE mechanism (rule 37) and its tail
    // contradicts the spend row's "all in" completeness prime in the conservative direction.
    const prefixEnd = 'that’s a real yearly bill. '
    const cut = base.indexOf(prefixEnd)
    expect(cut, 'the real-bill clause anchors the shared prefix').toBeGreaterThan(0)
    expect(budget.startsWith(base.slice(0, cut + prefixEnd.length)), 'the twins share the whole prefix verbatim').toBe(true)
    expect(base).toContain('only if you put it in your spending')
    expect(budget).toContain('only if you put it in one of your lines')
    // The old tail, "— most budgets don’t", went 2026-12-10: the budget's face now tells this household to give the
    // bill a line (`copy.spendCountState`), so a claim about what most budgets hold had no basis left.
    expect(budget.endsWith('only if you put it in one of your lines.'), 'the condition closes the note').toBe(true)
    expect(budget).not.toContain('most budgets')
  })

  // --- U9b: the budget AXIS copy is DIRECTION-NEUTRAL BY VETO, and until this arm the ONLY
  //     thing enforcing it was a prose comment in copy.ts keyed "DIRECTION-NEUTRAL by veto".
  //     The ruling is the council row dated 2026-07-03, "The budget side-quest cold-read"
  //     (docs/council-log.md — cited by DATE + TITLE on purpose: that log is reverse-
  //     chronological, so every new row pushes the line number down, and TODO.md has already
  //     rotted this pointer to `:31` twice). Its HONESTY-HAWK HARD VETO (conf 9) fired on
  //     directional-D "as EVERY elder first drafted it" — the vetoed drafts being "the
  //     essentials date comes forward / the two dates split apart".
  //
  //     WHY IT IS A HONESTY DEFECT AND NOT A STYLE ONE: the R27 100%-FPL/PTC inversion is
  //     REACHABLE post-U10-conversions, and the engine already ships the OPPOSITE claim —
  //     `dateFloorInversionNote`: "Your Essential lines alone get on track later than your
  //     full spending." A directional promise at the ASK manufactures the exact sin the module exists
  //     to prevent, on precisely the pre-65 cliff households U11 protects.
  //
  //     ⚠️ "split" IS NOT BANNED AND MUST NOT BE. The vetoed phrase is the two DATES splitting
  //     apart; `budgetCta`'s "Split what must hold from what could give" is the AXIS sense —
  //     splitting the budget LINES. Same verb, opposite object. Banning the lexeme would kill
  //     the veto-cleared, measured single-line CTA the council itself shipped.
  //
  //     ⚠️ KEY-SCOPED BY NAME, deliberately. A `budget`-PREFIX sweep would red
  //     `dateFloorInversionNote`'s honest inversion; a CONTROL_KEY_PREFIXES entry arms
  //     require-hedge (a modal), which is a different gate and would mush the CTA. ---
  it('U9b: the budget AXIS copy promises no DIRECTION — the 2026-07-03 hawk veto, enforced (drift-pin)', () => {
    const DIRECTIONAL = /sooner|earlier|later|faster|safer|sharper|comes? forward/i
    // Act 6 · RC14: the walk's invite (`budgetCta`) and sheet title (`budgetSheetTitle`) left with the walk; the axis is
    // asked in the Retirement expenses drawer, by its approach choice, its worksheet heading and the worksheet's intro.
    for (const k of ['profileLivingApproachBudget', 'profileLivingBudgetHeading', 'budgetSheetIntro'] as const) {
      expect(copy[k], `${k}: "${copy[k]}" promises a direction the engine can invert`).not.toMatch(DIRECTIONAL)
    }
    // NON-VACUITY, two ways. (1) The axis must still be NAMED — silencing the copy is not a
    // pass, or the gate would reward deleting the strings it guards.
    expect(copy.budgetSheetIntro, 'the axis survives: the two kinds').toContain('Essential or Extra')
    expect(copy.budgetSheetIntro, 'the axis survives: what could give').toContain('you’d cut in a bad year')
    // (2) The regex must be able to BITE. `dateFloorInversionNote` is the engine's own
    // opposite-direction disclosure — it MUST match, proving this is a live net and not a
    // pattern that happens to find nothing. It is also why the sweep is key-scoped: directional
    // truth is sanctioned in the gated POST-split disclosure, never in the pre-split ask.
    expect(copy.dateFloorInversionNote, 'the control: a real directional claim trips the regex').toMatch(DIRECTIONAL)
  })

  // --- The budgetless survivor-medical lean (council 2026-10-08, wf_7eb3303c-7f3). Its honesty
  //     condition is in the WORDS: it is a DISCLOSED CONSERVATIVE LEAN (insight 055), so no string
  //     may sell it as a correction, place it inside the research, or claim medical costs do not
  //     fall; the Hawk's narrowed veto rides on the hint never again saying a blank is fine; and the
  //     help line's old "only sizes your HSA" became false the day the figure took a second job. ---
  it('the survivor-medical strings disclose the lean and never sell it (the 2026-10-08 council’s honesty condition, drift-pin)', () => {
    const LEAN_STRINGS = [
      copy.oopAskInside,
      copy.oopAskOnTop,
      copy.oopHelpOnTop,
      copy.oopHelpGrowth,
      copy.oopHelpHsa,
      slots.oopHint('3,000', '3,400'),
      copy.assumptionSurvivorRatioHelp,
      slots.oopExceedsSpend('6,500', '5,000'),
      copy.stalenessPricingSpending,
    ] as const
    const OVERSELL = /\bcorrect(ion|ed|s)?\b|\bwithin blanchett\b|\b(medical|health( ?care)?|out-of-pocket)( health( ?care)?| medical)?( costs?| spending| bills?| expenses?)? (do|does|don['’]?t|doesn['’]?t|won['’]?t|will not|never) (not )?(fall|drop|shrink|go down|decrease|decline)\b|\bfix(ed|es)?\b/i
    for (const s of LEAN_STRINGS) expect(s, `"${s}" oversells the lean`).not.toMatch(OVERSELL)
    // NON-VACUITY: each banned framing trips the net — incl. the shipped strings' OWN vocabulary (out-of-pocket, spending, won't).
    for (const bad of [
      'This is a correction to the survivor ratio.', 'The share stays within Blanchett’s range.',
      'Medical costs do not fall when one of you is on your own.', 'Health costs don’t shrink later.',
      'Out-of-pocket costs don’t go down when one of you is on your own.', 'Your medical spending will not fall.',
      'Out-of-pocket health costs won’t drop.', 'Healthcare costs do not decrease.',
    ]) expect(bad, `"${bad}" must trip the net`).toMatch(OVERSELL)
    // The question says where the cost sits: a part of the one figure, on top of a budget's lines (his sit-down's note 18). A
    // blank is refused at Save, so nothing here says what one does, and nothing calls one fine.
    expect(copy.oopAskInside).toMatch(/of that is medical/)
    // Never "enter 0 here" (the entry-screens audit): at 0 the run drops the faster rise in medical costs, the rosy side.
    expect(copy.oopHelpOnTop).toMatch(/adds this to your lines\. If a line holds medical costs, take them out of that line/)
    expect(copy.oopHelpOnTop).not.toMatch(/enter 0/)
    expect(copy.oopHelpOnTop, 'never "inside": a medical line would count twice').not.toMatch(/inside/i)
    for (const s of [slots.oopHint('3,000', '3,400'), copy.oopBlankHelp, copy.errOopBlank]) expect(s).not.toMatch(/blank is fine|fine to leave|leaving it blank/i)
    expect(copy.oopHelpLead).toMatch(/Leave out premiums/)
    // The survivor-ratio help names the held-whole medical as B9's own choice, never a research finding (the 2026-10-09
    // read; the medical box said it a second time until note 33), and claims nothing about "the rest" (a
    // budget's sticky lines do not take the share either).
    expect(copy.assumptionSurvivorRatioHelp).toMatch(/B9 keeps the medical costs you enter at the full amount/)
    expect(copy.assumptionSurvivorRatioHelp, 'never the passive research-voiced draft').not.toMatch(/are held whole/)
    expect(copy.assumptionSurvivorRatioHelp).not.toMatch(/\bthe rest\b/i)
    // The M > S note is a NOTE: no directive, no figure in the template, both quoted figures annual.
    const note = slots.oopExceedsSpend('§§§', '¤¤¤')
    expect(lintCopy(note, ['advice-verb', 'false-certainty', 'free-numeral']), note).toEqual([])
    expect(note.match(/a year/g)?.length, 'both dollars wear their period').toBe(2)
  })

  // --- U17 §S4 — the `staleness*` WARNING REGISTER. The prefix's hedge/verdict EXEMPTION is
  //     documented law (copy.ts: chrome/note prefixes carry no odds and recommend nothing), which
  //     makes it the WEAKEST net in the catalog — and these are the strings that tell a household
  //     their saved answer may have moved. This arm sweeps every one of them through the two
  //     SCOPED gates the prefix exempts them from (superlative + free-numeral) on top of the three
  //     universal gates the catalog enumeration already applies, and then pins the aggregate
  //     line's specific promises. ---
  it('U17 §S4: every staleness* warning string clears the SCOPED gates too, not just the universal gates', () => {
    const staleness = entries.filter(([k]) => k.startsWith('staleness'))
    expect(staleness.length, 'there IS staleness copy to guard').toBeGreaterThan(4)
    // Control arm (burned/070 — the exemption must be REAL, or this sweep is theatre): these keys
    // are genuinely outside the verdict + control scopes, so nothing else reaches them.
    expect(isVerdictKey('stalenessDate'), 'the prefix is verdict-EXEMPT (the documented law)').toBe(false)
    expect(isControlKey('stalenessAca'), 'the prefix is control-EXEMPT').toBe(false)
    for (const [k, v] of staleness) {
      expect(
        lintCopy(v, ['false-certainty', 'advice-verb', 'superlative', 'free-numeral']),
        `${k}: "${v}"`,
      ).toEqual([])
    }
    // The one SLOTTED staleness string rides the sanctioned numeric channel (a calendar year), so
    // it is swept without free-numeral — the same split the SLOT_RENDER loop below applies.
    expect(lintCopy(SLOT_RENDER.stalenessBudgetLine, ['false-certainty', 'advice-verb', 'superlative'])).toEqual([])
  })

  it('U17 §S4: the AGGREGATE line claims nothing it cannot support — no rulebook named, no "rules changed" register, no answer-moved claim', () => {
    // Bucket 3's sentence must be TRUE OF EVERY MEMBER of a heterogeneous set (the ticker-blend
    // snapshot for a table-reading household, plus every clock of an unbuildable cross-build
    // draft). It may say ONLY that a reference table has a newer version than the save was
    // figured under. Insight 101 in its positive form.
    const line = copy.stalenessReferenceTables
    expect(line, 'never enters the "rules changed" register').not.toMatch(/rules? (have |has )?(been )?(changed|updated)/i)
    // THE NEGATIVE IS WIDER THAN THE WORDS WE HAPPENED TO AVOID (the F-pass nit): the first cut
    // enumerated eight nouns, so a rewrite reaching for "Part B", "premium", "subsidy" or
    // "fund-blend" would have passed every assertion while naming a rulebook. Every term below is
    // a thing a re-written aggregate could plausibly claim and MUST NOT — checked against the
    // shipped sentence, which contains none of them.
    expect(line, 'names no rulebook').not.toMatch(
      /\b(tax|medicare|medigap|marketplace|health|coverage|contribution|IRMAA|state|part\s*[a-d]|premiums?|subsidy|subsidies|bracket|deduction|limits?|funds?|ticker|blend|stocks?|bonds?|roth|social security)\b/i,
    )
    expect(line, 'never claims THEIR answer moved').not.toMatch(
      /your (answer|numbers|reading|plan) (has|have|is|are)? ?(changed|moved|updated)/i,
    )
    // …and the positive anchor (non-vacuity): it DOES disclose the re-base and DOES say plainly
    // that attribution is unavailable — silencing this set would be the opposite sin.
    expect(line).toMatch(/updated since your save/i)
    expect(line).toMatch(/can’t tell/i)
    // NUMBER-NEUTRAL (the re-verify nit): the bucket's only production-reachable member today is
    // the blend snapshot ALONE, so a plural breadth claim ("some of the tables … any of them")
    // was false for every household that could hear it. Pin the neutrality, since no other arm
    // can see a plural-about-a-singleton.
    expect(line, 'claims no breadth the bucket cannot support').not.toMatch(/\b(some of|several|any of them|a number of)\b/i)
    // The named family lines, by contrast, DO name their rulebook — so the negatives above are
    // measuring the aggregate's own discipline, not a property every staleness string has.
    expect(copy.stalenessAca).toMatch(/marketplace/i)
    expect(copy.stalenessMedicare).toMatch(/medicare/i)
    expect(copy.stalenessAca).not.toBe(copy.stalenessMedicare)
  })

  it('U17 §S4: the split killed the collapsed healthcare sentence and the two blend-naming clauses (insight 086 — no orphaned key, no resurrected falsehood)', () => {
    const all = Object.values(copy)
    // The old collapsed line told an all-65+ household "Health-coverage rules have been updated"
    // on an ACA-only move. It must not come back under any key.
    expect(all.some((v) => /health-coverage rules/i.test(v)), 'the collapsed healthcare line is dead').toBe(false)
    // The blend clock is unattributable now, so no string may claim the fund table is read
    // against THIS household's accounts (`BLEND_SNAPSHOT_AS_OF` is one MAX date over all rows).
    expect(
      all.some((v) => /fund data we read your accounts against/i.test(v)),
      'the blend-naming clause is dead on both routes',
    ).toBe(false)
    // …and the Caddie card #2 purge still holds: the jargon word never returns.
    expect(all.some((v) => /fund snapshots?/i.test(v)), 'the purged jargon stays purged').toBe(false)
  })

  // --- THE ENGINE'S OWN METHOD (the engine-domain council, 2026-09-27 — `report.pricing`, off
  //     `src/engine/pricingVersion.ts`). A change to how the ENGINE CODE works a figure out, with no law
  //     moved and no reference table re-dated. So its three lines never speak the rules register (the
  //     hero's "B9 used today’s rules" echo is for law — insight 074 inverted), never "reference
  //     data" (that is the aggregate's sentence, and nothing was re-dated), never "improved / refined /
  //     corrected" (each reads as "your number got better"), and never ONE DIRECTION: no past
  //     answer is kept, so B9 can't say which way his moved. The two method lines say it can be better or
  //     worse, in one phrase the direction net leaves out. ---
  const PRICING_PHRASES = [
    copy.stalenessPricingTax,
    copy.stalenessPricingStateTax,
    copy.stalenessPricingContributions,
    copy.stalenessPricingAca,
    copy.stalenessPricingSocialSecurity,
    copy.stalenessPricingSpending,
    copy.stalenessPricingCash,
    copy.stalenessPricingLifespans,
    copy.stalenessPricingMedicare,
  ] as const
  /** Every word the named method line can print: each family alone, and all eight in the plain list a line with too many takes
   *  (`reentry.test.tsx` walks every set the gate can compose). */
  const METHOD_LINES = [
    ...PRICING_PHRASES.map((p) => slots.stalenessPricing(p, p === copy.stalenessPricingMedicare)),
    slots.stalenessPricingMany(
      [
        copy.stalenessMethodTax,
        copy.stalenessMethodStateTax,
        copy.stalenessMethodContributions,
        copy.stalenessMethodSocialSecurity,
        copy.stalenessMethodCash,
        copy.stalenessMethodAca,
        copy.stalenessMethodSpending,
        copy.stalenessMethodMedicare,
      ].join(', '),
    ),
  ]
  const ENGINE_METHOD_LINES = [...METHOD_LINES, copy.stalenessPricingHedged, copy.stalenessReconfirmMedicareSpending]
  const RULES_REGISTER = /\brules?\b/i
  const REFERENCE_DATA = /reference data/i
  const IMPROVEMENT = /\b(improv|refin|correct)/i
  const EITHER_WAY = 'better or worse than it was when you saved'
  const DIRECTION = /\b(better|worse|rosier|harsher|higher|lower|more|less)\b/i

  it('the engine-method lines never speak the rules register, "reference data", an improvement, or one direction', () => {
    for (const line of ENGINE_METHOD_LINES) {
      expect(line, 'no law moved — never the rules register').not.toMatch(RULES_REGISTER)
      expect(line, 'nothing was re-dated — never the aggregate’s sentence').not.toMatch(REFERENCE_DATA)
      expect(line, 'never "your number got better"').not.toMatch(IMPROVEMENT)
      expect(line.replace(EITHER_WAY, ''), 'never one direction').not.toMatch(DIRECTION)
      expect(lintCopy(line, ['false-certainty', 'advice-verb', 'superlative', 'free-numeral']), line).toEqual([])
    }
    for (const line of [...METHOD_LINES, copy.stalenessPricingHedged]) expect(line, 'his answer may have moved, either way').toContain(EITHER_WAY)
    // CONTROLS (burned/070): every net bites a real sentence, or the sweep above is theatre.
    expect(copy.stalenessHeroNote, 'the rules register is real and this regex finds it').toMatch(RULES_REGISTER)
    expect(copy.stalenessReferenceTables, 'the aggregate’s sentence trips the reference-data net').toMatch(REFERENCE_DATA)
    expect('B9 refined how it works out your taxes.').toMatch(IMPROVEMENT)
    expect('B9 corrected how it works out your taxes.').toMatch(IMPROVEMENT)
    expect(Object.values(copy).some((v) => DIRECTION.test(v)), 'the direction net bites somewhere in the catalog').toBe(true)
  })

  it('the HEDGE says plainly it cannot tell; the RE-CONFIRM is conditional and names every premium the plan now prices itself', () => {
    expect(copy.stalenessPricingHedged).toMatch(/can’t tell/)
    const reconfirm = copy.stalenessReconfirmMedicareSpending
    expect(reconfirm, 'conditional, never a directive').toMatch(/^If /)
    for (const premium of ['Part B', 'Part D', 'Medigap', 'Medicare Advantage']) expect(reconfirm, premium).toContain(premium)
  })

  it('a line that names Medicare names the surcharge’s income LEVELS (the lines themselves moved, not only a cost) — and each engine-method line is distinct from every other staleness line', () => {
    expect(slots.stalenessPricing(copy.stalenessPricingMedicare, true)).toMatch(/Medicare’s income surcharge, and the levels where it starts/)
    // Text-keyed notes (ReEntry.tsx keys each <p> by its text): no engine-method line may equal any other
    // staleness line, or two would collide on the React key.
    const others = entries
      .filter(([k]) => k.startsWith('staleness') && !k.startsWith('stalenessPricing') && !k.startsWith('stalenessMethod') && k !== 'stalenessReconfirmMedicareSpending')
      .map(([, v]) => v)
    expect(others.length, 'there ARE other staleness lines to collide with').toBeGreaterThan(4)
    const own = [copy.stalenessPricingHedged, copy.stalenessReconfirmMedicareSpending, ...METHOD_LINES]
    expect(new Set(own).size, 'the engine-method lines are mutually distinct').toBe(own.length)
    for (const line of own) expect(others.filter((o) => o === line), line).toEqual([])
  })

  // --- F-B (U16 chair fix, cold-read panel): the STALE card's body drift-pin. Two falsehoods the
  //     cold read killed must stay dead: (1) "since we found this" — FALSE when the predecessor was the
  //     HELD card (nothing is "found" on a hold), so the body must never claim a find; (2) the body must
  //     positively affirm the ANSWER above is current (only the strategy read went stale) — the honest
  //     truth the coherent card carries. Planted mutant (b): restoring the old wording reds this pin. ---
  it('the stale card body kills "since we found this" and affirms the plan’s answer is current (F-B drift-pin)', () => {
    const body = copy.recommendStaleBody
    // (1) the false "found" claim is dead (untrue whenever the predecessor was the HELD card).
    expect(body, 'the "since we found this" falsehood must stay dead').not.toMatch(/found this/i)
    // Broadened past the one lexeme (insight 087 spirit): no "found"/"we made"/"we worked out" claim
    // that a HOLD predecessor would falsify — a synonym reword resurrecting the falsehood trips this.
    expect(body, 'no find/produce claim a hold predecessor would falsify').not.toMatch(/\b(found|we made|worked out|we built)\b/i)
    // (2) the positive anchor (non-vacuity — burned/070): the body affirms the plan's answer is current (Act 6 · RC8: no
    // answer sits ABOVE it on Tax Strategies, so "your answer above" named nothing there).
    expect(body, 'the body affirms the plan’s answer already reflects the change').toContain('Your answer already reflects them')
    // The heading names the state calmly (the strategy READ is out of date — true for held OR recommended).
    expect(copy.recommendStaleHeading, 'the heading names the strategy read out of date').toContain('out of date')
  })

  // --- U17 §S5: the save GESTURE + the saved-record CARD. Unlike staleness*, these prefixes are
  //     verdict-SCOPED (the 'recommend' entry in VERDICT_KEY_PREFIXES), so the scoped gates already
  //     reach them — this sweep proves that rather than assuming it, then pins the two things a
  //     presence-only assertion cannot see: that no line CLAIMS a save that did not happen, and
  //     that the CTA hints actually carry their rulings' content. ---
  const s5Keys = entries.filter(([k]) => k.startsWith('recommendSave') || k.startsWith('recommendRecord'))

  it('U17 §S5: every recommendSave*/recommendRecord* string clears the SCOPED gates too', () => {
    expect(s5Keys.length, 'there IS S5 gesture + card copy to guard').toBeGreaterThan(10)
    // Control arms (burned/070 — the scope must be REAL, or the sweep is theatre). These inherit
    // VERDICT scope from the existing 'recommend' prefix and must NOT be swept as controls (the
    // record carries enums, never a figure). The mortality arm is the substring landmine: the
    // matcher is /survivor/i, and "RecoveryLocked" must not be mistaken for it.
    expect(isVerdictKey('recommendSaveCta'), 'inherits verdict scope from the recommend prefix').toBe(true)
    expect(isControlKey('recommendSaveCta'), 'correctly OUTSIDE control scope').toBe(false)
    expect(
      isMortalityKey('recommendSaveRefusalRecoveryLockedHeading'),
      'recovery is not survivorship — the catastrophe net must not claim this key',
    ).toBe(false)
    // --- THE DISPLAY-REGISTER BAN (cold-read Card 7's BLOCKER, until now comment-only). The
    //     killed line was "We can no longer show this as current." — a claim about SHOWING that a
    //     household reads as "the advice still stands, we just can't display it". The fix shipped
    //     in `532cad82` ("It may no longer fit the two of you.") was defended by a comment beside
    //     the string and by NOTHING ELSE: no lexicon entry, no drift-pin, no rendered-text arm.
    //     Swept across ALL s5Keys rather than the one key, so the sin cannot migrate to a
    //     neighbour — measured, all 20 shipped values are already clean. ---
    const DISPLAY_REGISTER =
      /\b(show|shows|showing|shown|display|displays|displayed|displaying|render|renders|rendered|rendering|present|presents|presented)\b/i
    for (const [k, v] of s5Keys) {
      expect(lintCopy(v, ['false-certainty', 'advice-verb', 'superlative', 'free-numeral']), `${k}: "${v}"`).toEqual([])
      expect(v, `${k}: the verb is about the ADVICE, never the DISPLAY (Card 7 BLOCKER): "${v}"`).not.toMatch(
        DISPLAY_REGISTER,
      )
    }
    // NON-VACUITY: the killed sentence — and the SHORTER evasion of it — must both trip the net.
    // The shorter one matters: at 6 characters under the shipped line it clears any width gate,
    // so a pixel budget provably cannot catch it and only the register can.
    expect('We can no longer show this as current.', 'the killed BLOCKER must trip the register').toMatch(DISPLAY_REGISTER)
    expect('We can’t show this as current.', 'the shorter evasion trips it too — width gates cannot').toMatch(DISPLAY_REGISTER)
    // POSITIVE ANCHOR: silencing the line is not a pass — it must still name the ADVICE fitting
    // the household, in the reader's own frame.
    expect(copy.recommendRecordSuperseded, 'the lead still names the advice FITTING them').toMatch(/\bfit\b/)
    expect(copy.recommendRecordSuperseded, "the reader's frame survives").toContain('the two of you')
    // The one SLOTTED line rides the sanctioned numeric channel (a calendar year), so it is swept
    // without free-numeral — the same split the staleness arm and SLOT_RENDER apply.
    expect(lintCopy(SLOT_RENDER.recommendRecordSavedIn, ['false-certainty', 'advice-verb', 'superlative'])).toEqual([])
  })

  it('U17 §S5: EXACTLY ONE key may claim a completed save, and every refusal says nothing reached the device', () => {
    // The cardinal rule, made a test. The gesture RETURNS before the store is touched, so on both
    // routes a refusal means nothing was written — a refusal that says "we saved your plan" would
    // be a save reported that never happened. Purely NEGATIVE by design: an earlier draft pinned
    // the positive sentence "we saved your plan", which pinned a FALSEHOOD.
    // ⚠️ THIS REGEX USED TO MISS THE ONLY STRING IN THE CATALOG THAT ACTUALLY CLAIMS A SAVE.
    // It was `/\b(is|was|we|we’ve|we've)\s+\S*\s*(saved|kept|stored)\b/i` — auxiliary-led only —
    // and the permitted key reads "Saved in this browser: …", a PARTICIPIAL lead with no
    // auxiliary. So it matched 0 of 20 keys: the loop below was a filter over an empty set, and
    // the `continue` exclusion protected a string that would have passed anyway. Widened to
    // cover the participial lead (at the start or after terminal punctuation) plus the perfect
    // and passive auxiliaries. Measured after widening: EXACTLY ONE key matches — the badge —
    // so the loop stays green and the exclusion is load-bearing for the first time.
    const claimsASave =
      /(^|[—.!?]\s*)(saved|kept|stored)\b|\b(is|was|are|were|we|we’ve|we've|has been|have been|had been)\s+\S*\s*(saved|kept|stored)\b/i
    for (const [k, v] of s5Keys) {
      if (k === 'recommendSaveSavedBadge') continue
      expect(claimsASave.test(v), `${k} must not assert a completed save: "${v}"`).toBe(false)
    }
    // Non-vacuity (burned/070): the permitted key really does make the claim the others may not,
    // so the exclusion above is load-bearing rather than a filter over an empty set.
    // ⚠️ THIS MUST TEST `claimsASave` ITSELF. It used to assert `/saved/i` — a DIFFERENT and much
    // weaker regex — which is why the gap above stayed invisible: the control passed on a word
    // match while the regex under test matched nothing at all. A non-vacuity receipt that
    // exercises a different predicate than the one it certifies is not a receipt.
    expect(
      claimsASave.test(copy.recommendSaveSavedBadge),
      'the badge is the one key that DOES claim the save — proven with the SAME regex the loop uses',
    ).toBe(true)
    // And the record-invalid refusal positively carries the nothing-was-written clause.
    expect(
      copy.recommendSaveRefusalRecordInvalidBody,
      'the refusal states outright that nothing was written',
    ).toMatch(/saved nothing in this browser/i)
  })

  it('U17 §S5: the CTA hints carry R1 and R2 by CONTENT — the whole-plan truth, and the vault escalation', () => {
    // A presence-only assertion ("a hint renders") cannot see a hint trimmed to
    // "Keep this strategy read on this device". These pin the RULINGS: the write is whole-plan and
    // the reader is told BEFORE the tap, and the no-vault route names the ceremony it escalates
    // into. Each pinned across a SYNONYM set so a reword cannot quietly drop the disclosure.
    const wholePlan = /everything you(’|')ve entered|your whole plan|all of your|everything you entered/i
    const vaultSetup = /passphrase/i
    const backupCopy = /backup/i

    expect(copy.recommendSaveHintCeremony, 'R2: names the whole-plan write').toMatch(wholePlan)
    expect(copy.recommendSaveHintCeremony, 'R1: names the passphrase escalation').toMatch(vaultSetup)
    expect(copy.recommendSaveHintCeremony, 'R1: names the backup copy').toMatch(backupCopy)
    expect(copy.recommendSaveHintUpdate, 'R2: the update route still names the whole-plan write').toMatch(wholePlan)
    // The update route must NOT promise a ceremony it will not open.
    expect(copy.recommendSaveHintUpdate, 'no vault ceremony on the already-saved route').not.toMatch(vaultSetup)
  })

  it('U17 §S5: no line is a verbatim lift of a staleness* string', () => {
    // The staleness lines end "It now uses the new ones.", which is TRUE about a live recompute
    // and FALSE about a remembered one. Reuse would import that falsehood wholesale.
    const stalenessValues = new Set(entries.filter(([k]) => k.startsWith('staleness')).map(([, v]) => v))
    expect(stalenessValues.size, 'there ARE staleness strings to collide with').toBeGreaterThan(4)
    for (const [k, v] of s5Keys) {
      expect(stalenessValues.has(v), `${k} must not reuse a staleness line verbatim`).toBe(false)
    }
  })

  // The typed-below runs' frames (the whole-window rebuild's KTD7, `TypedBelowSpanFrame`): a one-run line on the Result
  // (A: "Each working year, the answer at…"), a several-year run on the gate or seat (TM's), and a one-year run on a
  // budget's quote — so the samples below render each branch of the frame at least once between them. The restatement
  // predicates (the walk-9 form council's call (1b)) are off on the one-run sample, so the full forms ("your spending of
  // $Q a year", "your figure of $T a year", "to your savings") are rendered too, and on elsewhere. Since the survivor-path
  // build every witness opens the gate, so the samples carry `bothAlive: true` but for the run's, which keeps the gate-off
  // words in the sample set too (the sweep below renders both ways).
  const SPAN_ONE: TypedBelowSpanFrame = {
    answer: 'This',
    opener: true,
    oneYear: false,
    typed: '84,000',
    quote: '90,000',
    source: 'spending',
    bothAlive: true,
    quoteNamed: false,
    typedNamed: false,
    savingsNamed: false,
  }
  const SPAN_RUN: TypedBelowSpanFrame = {
    answer: 'Your',
    opener: false,
    oneYear: false,
    typed: '84,000',
    quote: '105,000',
    source: 'spending',
    bothAlive: false,
    quoteNamed: true,
    typedNamed: true,
    savingsNamed: true,
  }
  const SPAN_YEAR: TypedBelowSpanFrame = {
    answer: 'This',
    opener: false,
    oneYear: true,
    typed: '100,985',
    quote: '105,000',
    source: 'budget',
    bothAlive: true,
    quoteNamed: true,
    typedNamed: false,
    savingsNamed: true,
  }
  // The survivor part's frames (the survivor-path build's KTD5; its opening and named answers the walk-9 form council's
  // call (4)): over the spending as the typed-below line says it, and over a budget as the out-of-date family does.
  const SURVIVOR_SPENDING: TypedBelowSurvivorFrame = { typed: '84,000', quote: '90,000', source: 'spending', names: 'none' }
  const SURVIVOR_BUDGET: TypedBelowSurvivorFrame = { typed: '90,000', quote: '105,000', source: 'budget', names: 'answers' }
  /** Amounts in the one amount rule (flip (iii)): two groups, B's and C's 2029–2032 run; and the pension household's
   *  2030–2031 credits. */
  const TWO_SHORT: TypedBelowAmount = { kind: 'two', groups: [{ figure: '4,015', firstYear: 2029, lastYear: 2030 }, { figure: '3,652', firstYear: 2031, lastYear: 2032 }] }
  const TWO_CREDIT: TypedBelowAmount = { kind: 'two', groups: [{ figure: '3,005', firstYear: 2030, lastYear: 2030 }, { figure: '3,368', firstYear: 2031, lastYear: 2031 }] }

  // --- slots: render with representative args, then scan. Slots are the SANCTIONED numeric channel,
  //     so they are NOT free-numeral scanned; the verdict voice still must hold. Record<keyof typeof
  //     slots, …> makes a new slot without a sample a COMPILE error (no silent no-op — burned/070). ---
  /** A chart's two sides, one on each track (the lines that say how both spend then name each). */
  const APART: SpendPair = [{ name: 'new what-if', track: 'floor' }, { name: 'your plan', track: 'full' }]
  /** Every form a spending style's price takes, each limit's words and each count's ends among them. */
  const STYLED_PRICE_FORMS: readonly StyledPriceForm[] = [
    { form: 'typical-low', share: '85%', when: 'when Alex is 90', low: { kind: 'about', n: 10 }, level: '61%' },
    { form: 'typical-limit', share: '85%', when: 'when Alex is 90', atLimit: { kind: 'about', n: 33 }, limit: { kind: 'essentials', budget: true }, years: 17 },
    { form: 'typical-below', share: '86%', when: 'when you are 90', below: { kind: 'more' } },
    { form: 'below-low', below: { kind: 'about', n: 71 }, low: { kind: 'about', n: 10 }, level: '70%' },
    { form: 'below-low', below: { kind: 'every' }, low: { kind: 'about', n: 10 }, level: '70%' },
    { form: 'below-cut', below: { kind: 'every' }, cut: { kind: 'every' } },
    { form: 'below-limit', below: { kind: 'about', n: 36 }, atLimit: { kind: 'about', n: 10 }, limit: { kind: 'essentials', budget: false }, years: 1 },
    { form: 'below', below: { kind: 'fewer' } },
    { form: 'cut-limit', cut: { kind: 'about', n: 85 }, atLimit: { kind: 'about', n: 56 }, limit: { kind: 'lower', share: '85%' }, years: 9 },
    { form: 'cut-limit', cut: { kind: 'every' }, atLimit: { kind: 'fewer' }, limit: { kind: 'either', budget: true }, years: 9 },
    { form: 'cut-limit', cut: { kind: 'about', n: 85 }, atLimit: { kind: 'about', n: 56 }, limit: { kind: 'either', budget: false }, years: 9 },
  ]

  const SLOT_RENDER: Record<keyof typeof slots, string> = {
    paperPrinted: slots.paperPrinted('December 24, 2026'),
    paperBalances: [slots.paperBalances('December 20, 2026', null), slots.paperBalances('December 1, 2026', 'December 20, 2026')].join(' '),
    paperTableStyle: [slots.paperTableStyle('Guardrails', 'full'), slots.paperTableStyle('Guardrails', 'floor')].join(' '),
    ssClaimYear: slots.ssClaimYear(2030),
    ssCutValue: slots.ssCutValue(15),
    ssCutOn: [slots.ssCutOn(15), slots.ssCutOn(100)].join(' '),
    assumptionMarketInflationOwn: slots.assumptionMarketInflationOwn('2.5%'),
    assumptionMarketProvenanceOne: [slots.assumptionMarketProvenanceOne('stock'), slots.assumptionMarketProvenanceOne('bond')].join(' '),
    ownRatesOn: [slots.ownRatesOn(['inflation']), slots.ownRatesOn(['stock growth', 'bond growth', 'inflation'])].join(' '),
    ownRatesAfter: [slots.ownRatesAfter('4.4%', '5%'), slots.ownRatesAfter('4.4%', '5%', '4.09%')].join(' '),
    ownRatesBlank: [slots.ownRatesBlank('8.15%', '5%'), slots.ownRatesBlank('8.15%', '5%', '4.69%')].join(' '),
    errOwnCosts: [slots.errOwnCosts('high', '3%'), slots.errOwnCosts('low', '0%')].join(' '),
    catchUpRothLine: [slots.catchUpRothLine('$8,000', '$150,000', 2026, null), slots.catchUpRothLine('$8,000', '$150,000', 2026, { base: '$24,500', holdsRoth: false }), slots.catchUpRothLine('$8,000', '$150,000', 2026, { base: '$24,500', holdsRoth: true })].join(' '),
    catchUpRothNext: [slots.catchUpRothNext('$8,000', false), slots.catchUpRothNext('$8,000', true)].join(' '),
    catchUpRothNote: slots.catchUpRothNote('$8,000'),
    ownRatesCash: slots.ownRatesCash('0.7%'),
    errOwnRateGrowth: [slots.errOwnRateGrowth('high', '5.6%', 'bonds', 30, '2.7%', 1966, 1995), slots.errOwnRateGrowth('low', '5.4%', 'stocks', 20, '2.2%', 1962, 1981)].join(' '),
    errOwnRateInflation: [slots.errOwnRateInflation('high', '5.4%', 30, '5.4%', 1966, 1995), slots.errOwnRateInflation('low', '1.9%', 30, '1.8%', 1928, 1957)].join(' '),
    ownRatesHistory: slots.ownRatesHistory(1928, 1995),
    ssClaimWindow: slots.ssClaimWindow(62, 70),
    fraEcho: slots.fraEcho(803),
    incomeSurvivorNote: slots.incomeSurvivorNote('Your spouse', 'you', 0.5, true),
    bandClockAges: slots.bandClockAges(63, 61),
    bandClockTodayDesc: slots.bandClockTodayDesc(63, 61),
    bandClockHorizonDesc: slots.bandClockHorizonDesc(93, 91),
    bandClockWorkStopsDesc: slots.bandClockWorkStopsDesc(64, 62),
    bandClockFirstStopDesc: slots.bandClockFirstStopDesc(60, 60),
    // U17 §S2.5 — the split marker names the essentials date; §S2 — the aged premise pair.
    bandClockWorkStopsSplitDesc: slots.bandClockWorkStopsSplitDesc(64, 62),
    bandAgedPremiseSaved: slots.bandAgedPremiseSaved(2024),
    bandAgedPremiseFresh: slots.bandAgedPremiseFresh(2024),
    bandClockAgesDesc: slots.bandClockAgesDesc(80, 78),
    // The aged-plan year-0 endpoint (U13 one-time-base law on the chart, 2026-07-10; re-aimed
    // at the BUILD year by U17 §S0.2 — it never described the save).
    bandClockBuiltDesc: slots.bandClockBuiltDesc(2024, 58, 59),
    bandAtRange: slots.bandAtRange(23, '$420k', '$1.2M', '$780k'),
    bandAtRangeRuin: slots.bandAtRangeRuin(23, '$120k'),
    bandAtRangeGone: slots.bandAtRangeGone(23),
    xOfTen: slots.xOfTen(7),
    xOfTenAtCeiling: slots.xOfTenAtCeiling(),
    dateInYears: slots.dateInYears(8),
    dateWindowEdgeNote: slots.dateWindowEdgeNote(2036),
    noDateInWindow: [slots.noDateInWindow(2036), slots.noDateInWindow(null)].join(' '),
    noDateInWindowRefiguring: slots.noDateInWindowRefiguring(2036),
    withOdds: slots.withOdds('7 of 10'),
    withOddsAtCeiling: slots.withOddsAtCeiling(),
    dateFloorOdds: [slots.dateFloorOdds(9), slots.dateFloorOdds(10)].join(' '),
    dateTradeoff: slots.dateTradeoff(2, slots.xOfTen(8)),
    ladderMarkAria: slots.ladderMarkAria(6, slots.xOfTen(9), 'crown', false),
    ladderCaveatAgedBalances: slots.ladderCaveatAgedBalances(2024),
    noDateHowClose: slots.noDateHowClose(slots.xOfTen(7)),
    floorReadoutTrimNoteSince: slots.floorReadoutTrimNoteSince(2025),
    dateFloorCovered: [slots.dateFloorCovered(4, slots.dateFloorOdds(9), true), slots.dateFloorCovered(1, slots.dateFloorOdds(10), false), slots.dateFloorCovered(0, slots.dateFloorOdds(9), false)].join(' '),
    budgetUntilSaved: [slots.budgetUntilSaved('78,000', false), slots.budgetUntilSaved('118,000', true)].join(' '),
    moneyPictureEnds: [slots.moneyPictureEnds('Sam'), slots.moneyPictureEnds(copy.personYou)].join(' '),
    budgetMedicalCarried: slots.budgetMedicalCarried('6,500'),
    budgetMedicalExceedsTotal: slots.budgetMedicalExceedsTotal('6,500', '5,000'),
    budgetRunningTotal: slots.budgetRunningTotal('5,833', '70,000'),
    retirementHoldOpensIn: [
      slots.retirementHoldOpensIn([{ name: 'Alex', year: 2029 }, { name: 'Sam', year: 2032 }]),
      slots.retirementHoldOpensIn([{ name: 'Alex', year: 2029 }, { name: 'Sam', year: 2029 }]),
      slots.retirementHoldOpensIn([{ name: 'Sam', year: 2032 }]),
    ].join(' '),
    budgetAmountIsYearly: slots.budgetAmountIsYearly('6,000'),
    budgetAmountIsMonthly: slots.budgetAmountIsMonthly('833'),
    budgetTierSplit: slots.budgetTierSplit('36,000', '42,000'),
    budgetRunningTotalFirstYear: slots.budgetRunningTotalFirstYear('118,000'),
    budgetTierSplitFirstYear: slots.budgetTierSplitFirstYear('76,000', '42,000'),
    budgetRepeatInFirstYear: [slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 0), slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 1), slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 2)].join(' '),
    budgetRepeatYears: [
      slots.budgetRepeatYears([2026, 2031, 2036], true, true),
      slots.budgetRepeatYears([2026, 2031], false, true),
      slots.budgetRepeatYears([2026], false, true),
      slots.budgetRepeatYears([0, 5, 10], true, false),
      slots.budgetRepeatYears([3], false, false),
    ].join(' '),
    budgetRateReadBack: [
      slots.budgetRateReadBack('slower', 2036, '7,355', false),
      slots.budgetRateReadBack('faster', 2036, '12,000', true),
      slots.budgetRateReadBack('same', 2036, '10,050', false),
    ].join(' '),
    budgetBackToSingleKeeps: slots.budgetBackToSingleKeeps('118,000'),
    budgetRemoveLine: slots.budgetRemoveLine('Groceries'),
    budgetEditLine: slots.budgetEditLine('Groceries'),
    budgetDoneWithLine: slots.budgetDoneWithLine('Groceries'),
    lineAmountIn: slots.lineAmountIn('1,200', true),
    lineAmountRepeats: slots.lineAmountRepeats('40,000', 5),
    lineStartsIn: slots.lineStartsIn(3),
    lineEndsAfter: slots.lineEndsAfter(9),
    lineStartsInYear: slots.lineStartsInYear(2029),
    lineEndsAfterYear: slots.lineEndsAfterYear(2035),
    lineGoesUp: slots.lineGoesUp('4%'),
    linesCopied: slots.linesCopied(6),
    linesCopiedMedical: slots.linesCopiedMedical('6,000', '3,000'),
    lineNotCopiedStarts: slots.lineNotCopiedStarts('Trips'),
    lineNotCopiedRepeats: slots.lineNotCopiedRepeats('A new car', 5),
    linesReplaceAsk: slots.linesReplaceAsk(6),
    errBudgetWindowCalendarYearFrom: slots.errBudgetWindowCalendarYearFrom(2026),
    budgetMoreOptionsFor: slots.budgetMoreOptionsFor('Groceries'),
    healthQuoteLimit: [slots.healthQuoteLimit('85,000', true), slots.healthQuoteLimit('63,000', false)].join(' '),
    stepDownNote: slots.stepDownNote(2030),
    oopHint: slots.oopHint('3,000', '3,400'),
    oopUseTypical: [slots.oopUseTypical('250', true), slots.oopUseTypical('3,000', false)].join(' '),
    oopExceedsSpend: slots.oopExceedsSpend('6,500', '5,000'),
    factsMore: slots.factsMore(3),
    missingFactOf: slots.missingFactOf('Birth year', 'your spouse'),
    // Each form that claims room or a target also swept under the plan's rules at its head (council wf_22c66859-ea9).
    // U10's walk (B-W2): each form again on a plan that holds a spending style ("with spending as entered, without <rule>").
    verdictRoomClause: [slots.verdictRoomClause('6,500'), slots.verdictRoomClause('6,500', '', 'bigger'), slots.verdictRoomClause('6,500', '', 'current'), slots.verdictRoomClause('5,470', '', undefined, 'Floor and Ceiling'), slots.verdictRoomClause('5,470', '', 'current', 'Guardrails')].join(' '),
    verdictTrimClause: [slots.verdictTrimClause('2,500'), slots.verdictTrimClause('2,500', '', 'bigger'), slots.verdictTrimClause('2,500', '', 'current'), slots.verdictTrimClause('2,500', '', undefined, 'Guardrails')].join(' '),
    verdictRoomLead: [slots.verdictRoomLead('6,500'), slots.verdictRoomLead('6,500', '', 'bigger'), slots.verdictRoomLead('6,500', '', 'current'), slots.verdictRoomLead('6,500', '', undefined, 'Guardrails')].join(' '),
    verdictRoomSized: [slots.verdictRoomSized('6,500', '7,100'), slots.verdictRoomSized('6,500', '6,900', '', 'bigger'), slots.verdictRoomSized('6,500', '6,900', '', 'current'), slots.verdictRoomSized('6,500', '7,100', '', undefined, 'Floor and Ceiling')].join(' '),
    verdictRoomWithinStep: [slots.verdictRoomWithinStep('6,500'), slots.verdictRoomWithinStep('6,500', '', 'bigger'), slots.verdictRoomWithinStep('6,500', '', 'current'), slots.verdictRoomWithinStep('6,500', '', undefined, 'Guardrails')].join(' '),
    verdictRoomSurvivorShort: [slots.verdictRoomSurvivorShort('6,500'), slots.verdictRoomSurvivorShort('6,500', '', 'Guardrails')].join(' '),
    verdictTrimLead: [slots.verdictTrimLead('10,000'), slots.verdictTrimLead('10,000', '', 'bigger'), slots.verdictTrimLead('10,000', '', 'current'), slots.verdictTrimLead('10,000', '', undefined, 'Floor and Ceiling')].join(' '),
    verdictTrimSized: [slots.verdictTrimSized('10,000', '6,400'), slots.verdictTrimSized('10,000', '6,400', '', 'bigger'), slots.verdictTrimSized('10,000', '6,400', '', 'current'), slots.verdictTrimSized('10,000', '6,400', '', undefined, 'Guardrails'), slots.verdictTrimSized('10,000', '6,400', '', undefined, 'Guardrails', true)].join(' '),
    // Gap 4's U15: every clause form that quotes the entered spend, with the first-year words in it.
    verdictFirstYear: (() => {
      const q = slots.verdictFirstYear('A new car', '40,000', 5, 0)
      const q2 = slots.verdictFirstYear('A new car', '40,000', 5, 2)
      return [
        slots.verdictRoomClause('9,833', q),
        slots.verdictRoomLead('9,833', q2),
        slots.verdictRoomWithinStep('9,833', q),
        slots.verdictRoomSurvivorShort('9,833', q),
        slots.verdictRoomSized('9,833', '12,400', q),
        slots.verdictTrimClause('9,833', q),
        slots.verdictTrimLead('9,833', q),
        slots.verdictTrimSized('9,833', '6,400', q),
      ].join(' ')
    })(),
    // U10's small read, P-H2: every clause form that quotes the entered spend, with a line in it that ends, alone, with
    // more, and after a repeat's words.
    verdictFirstYearEnds: (() => {
      const q = slots.verdictFirstYearEnds('Mortgage & taxes', '18,000', 2034, 0)
      const q2 = slots.verdictFirstYearEnds('Mortgage & taxes', '18,000', 2034, 2)
      const both = slots.verdictFirstYear('A new car', '40,000', 5, 0) + slots.verdictFirstYearEnds('Mortgage & taxes', '18,000', 2034, 1, true)
      return [
        slots.verdictRoomClause('5,470', q),
        slots.verdictRoomLead('5,470', q2),
        slots.verdictRoomWithinStep('5,470', q),
        slots.verdictRoomSurvivorShort('5,470', q),
        slots.verdictRoomSized('5,470', '6,400', both),
        slots.verdictTrimClause('5,470', q),
        slots.verdictTrimLead('5,470', both),
        slots.verdictTrimSized('5,470', '4,400', q),
      ].join(' ')
    })(),
    careVerdictOnTop: [slots.verdictTrimClause('6,500', slots.careVerdictOnTop(false)), slots.verdictRoomSized('6,500', '7,800', slots.verdictLoans(2055) + slots.careVerdictOnTop(true))].join(' '),
    purchasesVerdictOnTop: [slots.verdictTrimClause('6,500', slots.purchasesVerdictOnTop(false)), slots.verdictRoomSized('6,500', '7,800', slots.verdictLoans(2055) + slots.careVerdictOnTop(true, true) + slots.purchasesVerdictOnTop(true))].join(' '),
    // Gap 4's U13: every clause form that quotes the entered spend, with the loan payments after it (with an end year,
    // with none), and with the first-year words before them.
    verdictLoans: (() => {
      const one = slots.verdictLoans(2055)
      const two = slots.verdictLoans(2030)
      const open = slots.verdictLoans(null)
      const both = slots.verdictFirstYear('A new car', '40,000', 5, 0) + one
      return [
        slots.verdictRoomClause('6,500', one),
        slots.verdictRoomLead('6,500', two),
        slots.verdictRoomWithinStep('6,500', open),
        slots.verdictRoomSurvivorShort('6,500', one),
        slots.verdictRoomSized('9,833', '12,400', both),
        slots.verdictTrimClause('6,500', two),
        slots.verdictTrimLead('6,500', one),
        slots.verdictTrimSized('6,500', '5,400', both),
      ].join(' ')
    })(),
    verdictRethinkClause: slots.verdictRethinkClause(),
    verdictHoldClause: (['borderline', 'on-track'] as const)
      .flatMap((state) => [slots.verdictHoldClause(state), slots.verdictHoldClause(state, 'as-entered'), slots.verdictHoldClause(state, { without: 'Floor and Ceiling' })])
      .join(' '),
    verdictSurvivorStepDown: slots.verdictSurvivorStepDown('3,460', '2,050'),
    // The survivor card's spending-basis line (ruled 2026-10-14, b9-toronto1) — sampled at the health seeds'
    // figures ($4,958.33 → "4,960" on your own, $6,500 together).
    verdictSurvivorSpendBasis: [slots.verdictSurvivorSpendBasis('4,960', '6,500', null), slots.verdictSurvivorSpendBasis('4,960', '6,500', { rule: 'Guardrails' }), slots.verdictSurvivorSpendBasis('4,960', '6,500', 'either')].join(' '),
    // The ask-for-Medicare-extras unit — the fork label + the bi-directional disclosures.
    medicareExtrasForkTypical: slots.medicareExtrasForkTypical('203'),
    medicareExtrasPanelStanding: slots.medicareExtrasPanelStanding('203'),
    medicareExtrasTypicalOne: slots.medicareExtrasTypicalOne('Craig', '203'),
    medicareExtrasTypicalBoth: slots.medicareExtrasTypicalBoth('203'),
    medicareExtrasFactEntered: slots.medicareExtrasFactEntered('You', '220'),
    medicareExtrasFactNone: slots.medicareExtrasFactNone('Your spouse'),
    medicareExtrasFactTypical: slots.medicareExtrasFactTypical('Craig', '203'),
    // P3·U10 — the two-futures delta readouts (frequency-first, hedge-bearing by construction;
    // the samples double as the require-hedge control corpus below).
    sequencingDelta: slots.sequencingDelta(slots.xOfTen(8), slots.xOfTen(7)),
    // U17 §S1 — the start names the CALENDAR year (wall-time-stable), tense picked by `passed`.
    rothPlanEcho: slots.rothPlanEcho('40,000', 2028, false, 5),
    // The winning-plan card's other two conversion arms (2026-08-05). Both quote the HOUSEHOLD'S own
    // figure, so both are sampled with a deliberately UN-round amount — the exact shape the actionable
    // dialect would have misquoted, kept here so the provenance split stays visible in the guard.
    rothPlanTakenOut: slots.rothPlanTakenOut('43,617'),
    rothPlanReplaces: slots.rothPlanReplaces('43,617'),
    // The CROWNED schedule (not the echo — different speech act). Sampled on its PASSED arm, which is
    // the one every aged vault renders and the one that used to claim the plan had "started".
    rothPlanRanked: [slots.rothPlanRanked('43,000', 9, 2026, true), slots.rothPlanRanked('43,000', 9, 2032, true, false)].join(' '),
    // Gap 6's line plan (U3): every arm of each line sentence (years from the rows; none in hand; no year with the line),
    // joined so each key's one sample reads the whole sentence family.
    linePlanHeldWindow: [slots.linePlanHeldWindow(copy.conversionLineMedicare1, [2028, 2029, 2030], [{ years: [2026, 2027], reason: { kind: 'before-first-bill', billYear: 2030, incomeYear: 2028 } }]), slots.linePlanHeldWindow(copy.conversionLineMarketplaceLimit, [2026, 2027, 2028, 2029, 2030, 2031], [{ years: [2032], reason: { kind: 'turning-65', who: 'one-of-two' } }, { years: [2033], reason: { kind: 'on-medicare', living: 'both' } }])].join(' '),
    linePlanWindowWhy: slots.linePlanWindowWhy([{ years: [2026, 2027, 2028], reason: { kind: 'working', who: 'both' } }, { years: [2029], reason: { kind: 'working', who: 'one-of-two' } }, { years: [2030], reason: { kind: 'working', who: 'one' } }, { years: [2032, 2033], reason: { kind: 'on-medicare', living: 'both' } }, { years: [2034], reason: { kind: 'on-medicare', living: 'one' } }, { years: [2051, 2052, 2053], reason: { kind: 'on-medicare', living: 'one-of-two' } }, { years: [2026, 2027], reason: { kind: 'no-limit-rules' } }, { years: [2026, 2027], reason: { kind: 'no-discount' } }, { years: [2026, 2027], reason: { kind: 'before-first-bill', billYear: 2030, incomeYear: 2028 } }, { years: [2060, 2061], reason: { kind: 'after-last-bill', billYear: 2061, incomeYear: 2059 } }, { years: [2031], reason: { kind: 'working', who: 'one-other-on-medicare' } }, { years: [2032], reason: { kind: 'turning-65', who: 'one-of-two' } }, { years: [2033], reason: { kind: 'turning-65', who: 'both' } }, { years: [2034], reason: { kind: 'turning-65', who: 'one' } }, { years: [2053, 2054], reason: { kind: 'outlived', lastYear: 2052, couple: true } }, { years: [2063], reason: { kind: 'outlived', lastYear: 2062, couple: false } }, { years: [2057, 2058], reason: { kind: 'outlived-bill', lastYear: 2058, couple: true } }, { years: [2067], reason: { kind: 'outlived-bill', lastYear: 2067, couple: false } }, { years: [2056, 2057], reason: { kind: 'ran-out', year: 2055 } }, { years: [2062], reason: { kind: 'ended', lastYear: 2061 } }, { years: [2048, 2050, 2051, 2052], reason: { kind: 'this-future' } }, ]),
    rothPlanEchoLine: [slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, [2026, 2027, 2028]), slots.rothPlanEchoLine(copy.conversionLineBracket22, [2027]), slots.rothPlanEchoLine(copy.conversionLineMedicare1, [2027, 2028, 2031]), slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, null), slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, []), slots.rothPlanEchoLine(copy.conversionLineBracket12, [2026, 2027, 2028], [2035, 2036]), slots.rothPlanEchoLine(copy.conversionLineBracket12, [2026], [2031, 2035, 2036]), slots.rothPlanEchoLine(copy.conversionLineBracket10, [], [2026, 2027])].join(' '),
    rothStretchEchoLine: [slots.rothStretchEchoLine(copy.conversionLineBracket22, 2032, 2034, null), slots.rothStretchEchoLine(copy.conversionLineBracket22, 2032, 2032, []), slots.rothStretchEchoLine(copy.conversionLineBracket22, 2032, 2033, [], [2032, 2033])].join(' '),
    rothPlanReplacesStretches: slots.rothPlanReplacesStretches(3),
    rothPlanTakenOutStretches: slots.rothPlanTakenOutStretches(3),
    trayRothInStretches: slots.trayRothInStretches(3),
    setSourcePretax: slots.setSourcePretax('Alex’s'),
    setWithdrawalSaid: [slots.setWithdrawalSaid('20,000', copy.setSourceRoth, 2030, 2034), slots.setWithdrawalSaid('20,000', copy.setSourceTaxable, 2030, 2030)].join(' '),
    settingsSetSaid: slots.settingsSetSaid(slots.setWithdrawalSaid('20,000', copy.setSourceRoth, 2030, 2034)),
    setWithdrawalLeftOut: [slots.setWithdrawalLeftOut([2027], 'Sam', false), slots.setWithdrawalLeftOut([2027, 2028], 'you', true), slots.setWithdrawalLeftOut([2027, 2028, 2029], 'your spouse', false)].join(' '),
    setWithdrawalPassed: slots.setWithdrawalPassed(2027),
    setWithdrawalEnds: [slots.setWithdrawalEnds('Alex', false), slots.setWithdrawalEnds('you', true)].join(' '),
    setWithdrawalTooEarly: [slots.setWithdrawalTooEarly('Sam', false, 2031), slots.setWithdrawalTooEarly('you', true, 2031)].join(' '),
    trayRefusedSetUnder60: [slots.trayRefusedSetUnder60('Sam', false, 2031), slots.trayRefusedSetUnder60('you', true, 2031)].join(' '),
    traySetHolds: slots.traySetHolds(['Alex’s 401(k)', 'Alex’s IRA']),
    traySetNth: slots.traySetNth(2),
    traySetDelete: slots.traySetDelete(2),
    traySetNeeds: slots.traySetNeeds(2, copy.traySetNeedsAmount),
    traySetShareYear: slots.traySetShareYear(copy.setSourceRoth, 2031),
    movedPretaxRow: slots.movedPretaxRow('4,210'),
    setShortBalance: [slots.setShortBalance('20,000', copy.setSourceRoth, '3,100'), slots.setShortBalance('20,000', copy.setSourceRoth, null)].join(' '),
    setShortNeed: [slots.setShortNeed('20,000', copy.setSourceTaxable, '3,100'), slots.setShortNeed('20,000', copy.setSourceTaxable, null)].join(' '),
    setShortAge: slots.setShortAge('20,000', copy.setSourceRoth),
    trayRothStretch: slots.trayRothStretch(2),
    trayRothDeleteStretch: slots.trayRothDeleteStretch(2),
    trayRothStretchNeeds: slots.trayRothStretchNeeds(2, copy.trayRothNeedsAmount),
    trayRothShareYear: slots.trayRothShareYear(2031),
    trayRothHeldNoLine: [slots.trayRothHeldNoLine(copy.conversionLineBracket22, 2030, 2030), slots.trayRothHeldNoLine(copy.conversionLineMarketplaceLimit, 2032, 2033)].join(' '),
    trayRothGapYears: [slots.trayRothGapYears([2030]), slots.trayRothGapYears([2030, 2031, 2032])].join(' '),
    rothPlanReplacesLine: [slots.rothPlanReplacesLine(copy.conversionLineMarketplaceLimit, [2026, 2027, 2028]), slots.rothPlanReplacesLine(copy.conversionLineMarketplaceLimit, null), slots.rothPlanReplacesLine(copy.conversionLineMarketplaceLimit, [])].join(' '),
    rothPlanTakenOutLine: [slots.rothPlanTakenOutLine(copy.conversionLineMarketplaceLimit, [2026, 2027, 2028]), slots.rothPlanTakenOutLine(copy.conversionLineMarketplaceLimit, null), slots.rothPlanTakenOutLine(copy.conversionLineMarketplaceLimit, [])].join(' '),
    // Council 2026-07-30 — the band note naming BOTH spending levels. Sampled with a REAL gap
    // (74,000 vs 46,000, the datesplit shape) rather than equal figures, so the guard reads the
    // sentence a household actually meets. `band*` leads neither prefix list, so these ride the three
    // universal gates — correct: they state two arithmetic facts and must wear no hedge.
    bandPricesFullBudgetWithLevels: slots.bandPricesFullBudgetWithLevels('74,000', '46,000'),
    bandPricesEssentialsWithLevels: slots.bandPricesEssentialsWithLevels('46,000', '74,000'),
    // W8-R7: the full-budget caption where the run counts a working year at another figure. Sampled on each word
    // ("own" for a fresh figure, "last" for an out-of-date one) at walk 8's own figures (T's, and ST's budget twin).
    bandCountsWorkingYearsNote: `${slots.bandCountsWorkingYearsNote('84,000', '90,000', false)} ${slots.bandCountsWorkingYearsNote('84,000', '105,000', true)} ${slots.bandCountsWorkingYearsNote('84,000', '90,000', false, 'Guardrails')}`,
    // The fan's words on a plan that holds a spending style (the headline build's U3).
    bandPricesFullBudgetWithout: slots.bandPricesFullBudgetWithout('Guardrails'),
    fanWithoutStyle: [slots.fanWithoutStyle('Guardrails', 'full', { year: 2035 }), slots.fanWithoutStyle('Floor and Ceiling', 'floor', TWO_STOPS)].join(' '),
    fanNoDateWithoutStyle: slots.fanNoDateWithoutStyle('Guardrails', 2036),
    // Where a page drawn at the plan's entered year says why (the headline build's U3): every place, each kind.
    enteredStop: (['table', 'figures', 'chart', 'charts', 'claims', 'totals', 'others', 'conversions'] as const)
      .flatMap((place) => (['without', 'only-with', 'essentials'] as const).map((kind) => slots.enteredStop(place, kind === 'essentials' ? TWO_STOPS : { year: 2035 }, { kind, rule: 'Guardrails' })))
      .join(' '),
    stressEnteredStop: (['without', 'only-with', 'essentials'] as const).flatMap((kind) => [[false, false], [true, false], [false, true]].map(([w, both]) => slots.stressEnteredStop('if you stop in 2035', { kind, rule: 'Guardrails' }, w, both))).join(' '),
    enteredStopOfRun: (['without', 'only-with', 'essentials'] as const)
      .flatMap((kind) => [slots.enteredStopOfRun('Your plan', true, { year: 2035 }, { kind, rule: 'Guardrails' }), slots.enteredStopOfRun('Work to 63', false, { year: 2035 }, { kind, rule: 'Floor and Ceiling' })])
      .join(' '),
    bandCountsWorkingYearsWithLevels: [slots.bandCountsWorkingYearsWithLevels('90,000', false, '105,000', '105,000'), slots.bandCountsWorkingYearsWithLevels('90,000', false, '105,000', '105,000', undefined, true)].join(' '),
    // U17 §S6 — the applied conversion's own passed start, STATED where §S1's refusal used to fire.
    // Named `leverRoth*` on purpose: a `roth*` spelling would be control-scoped and require-hedge
    // would demand a modal on a year read straight from the reader's saved plan (see the slot's
    // own note). It rides the three universal gates, which is the right scope for a plain fact.
    leverRothAlreadyApplied: slots.leverRothAlreadyApplied(2025),
    // P3·U11 — the Healthcare sheet's readout slots (require-hedge-swept by their prefixes).
    acaCostStatus: slots.acaCostStatus('July 3, 2026'),
    acaCostStatusEnhanced: slots.acaCostStatusEnhanced('July 3, 2026'),
    // The OVERDUE twins. They ride the same `acaCost*` prefix, so require-hedge (the STRONGEST
    // net in the catalog) already bites them — unlike a `staleness*`/`reentry*` warning key,
    // which is hedge- AND verdict-exempt and would need its own arm.
    acaCostStatusOverdue: slots.acaCostStatusOverdue('July 3, 2026'),
    acaCostStatusEnhancedOverdue: slots.acaCostStatusEnhancedOverdue('July 3, 2026'),
    acaCostNet: slots.acaCostNet('11,200', 2026),
    // The U6 card's M17: the full-price twin, past the line on the middle path.
    acaCostNetFull: slots.acaCostNetFull('19,200', 2026),
    acaCostNetOtherCover: slots.acaCostNetOtherCover('11,200', 2028),
    acaCostNetFullOtherCover: slots.acaCostNetFullOtherCover('19,200', 2028),
    acaCostCliff: slots.acaCostCliff(3),
    acaCostCliffOverCliff: slots.acaCostCliffOverCliff(3, '84,600'),
    dateFloorNotWithin: [slots.dateFloorNotWithin(2036), slots.dateFloorNotWithin(null)].join(' '),
    dateFloorNotWithinRefiguring: slots.dateFloorNotWithinRefiguring(2036),
    dateFloorNotWithinEither: slots.dateFloorNotWithinEither(2036),
    shadowRateLine: slots.shadowRateLine(34),
    shadowRateHeadroom: slots.shadowRateHeadroom(2026, '66,600', '84,600', '18,000'),
    // The U6 card's M3 and M1: the past-the-line discount fact, and the conversion tile's tax-alone and block arms.
    shadowRateOverLine: slots.shadowRateOverLine(2026, '90,900', '84,600', '6,300'),
    shadowRateLaterLimit: slots.shadowRateLaterLimit('83,900'),
    // The mixed years' card (council wf_cab79ec0-d53, 2026-12-07): the room arm one year and many, its odds line, and the
    // past arm with one limit and a range, with and without the count.
    acaCostMixedRoom: [
      slots.acaCostMixedRoom('in 2030 and 2031', true, 2031, '67,300', '83,900', '16,600'),
      slots.acaCostMixedRoom('in 2030', false, 2030, '67,000', '83,900', '16,900'),
    ].join(' '),
    // Their twins where a year is one someone turns 65 in, split by their birth month: the same arms.
    acaCostMixedRoomPart: [
      slots.acaCostMixedRoomPart('from 2030 to 2032', true, 2032, '76,400', '84,500', '8,100'),
      slots.acaCostMixedRoomPart('in 2030', false, 2030, '67,000', '83,900', '16,900'),
    ].join(' '),
    acaCostMixedPastPart: [
      slots.acaCostMixedPastPart('from 2030 to 2032', true, '83,900', '84,600', 2, 3),
      slots.acaCostMixedPastPart('in 2030', false, '83,900', '83,900', 1, 1),
      slots.acaCostMixedPastPart('in 2030 and 2031', true, '83,900', '83,900', 0, 2),
    ].join(' '),
    acaCostMixedOdds: slots.acaCostMixedOdds(2031, 1),
    acaCostMixedPast: [
      slots.acaCostMixedPast('from 2030 to 2050', true, '83,900', '83,900', 5, 21),
      slots.acaCostMixedPast('in 2030', false, '83,900', '84,600', 1, 1),
      slots.acaCostMixedPast('from 2030 to 2032', true, '83,900', '83,900', 0, 3),
    ].join(' '),
    shadowRateTaxOnly: slots.shadowRateTaxOnly(12),
    // Each block arm with and without the Medicare surcharge its conversions raise (the yield build's U8 review).
    shadowRateBlock: [
      slots.shadowRateBlock('20,000', 2026, '13,300', '3,000', '10,300'),
      slots.shadowRateBlock('20,000', 2026, '15,700', '3,000', '10,300', { amountFormatted: '2,400', billedSpan: 'in 2028' }),
    ].join(' '),
    // The U6 re-walk (b9-7): the block over every marketplace year the plan converts in, both arms.
    shadowRateBlockYears: [
      slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', '54,900', '11,200', '43,700', 2026, '13,300'),
      slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', '58,600', '12,000', '44,200', 2026, '13,300', { amountFormatted: '2,400', billedSpan: 'from 2028 to 2031' }),
    ].join(' '),
    shadowRateBlockYearsSome: [
      slots.shadowRateBlockYearsSome('80,000', 'from 2026 to 2029', '2027 to 2029', false, '45,900', '12,000', '33,900'),
      slots.shadowRateBlockYearsSome('80,000', 'from 2026 to 2029', '2026 to 2028', false, '47,800', '12,000', '33,400', { amountFormatted: '2,400', billedSpan: 'from 2028 to 2031' }),
    ].join(' '),
    // The U8 review: the block where none of the conversions takes its year past the line, one year and many, with a part
    // left out at $0 and with the surcharge; its round 2: the years past the line even without their conversions, one year
    // and many, with and without the surcharge.
    shadowRateBlockNone: [
      slots.shadowRateBlockNone('15,000', 'in 2027', false, '4,200', '2,400', '1,800'),
      slots.shadowRateBlockNone('60,000', 'from 2026 to 2029', true, '15,000', '9,600', '5,400'),
      slots.shadowRateBlockNone('45,000', 'from 2027 to 2029', true, '11,400', '9,900', null, { amountFormatted: '1,500', billedSpan: 'in 2029' }),
      slots.shadowRateBlockNone('45,000', 'from 2027 to 2029', true, '9,900', '9,900', null, undefined, true),
      slots.shadowRateBlockNone('15,000', 'in 2027', false, '4,800', '3,300', null, { amountFormatted: '1,500', billedSpan: 'in 2029' }, true),
    ].join(' '),
    healthConversionCrossOdds: slots.healthConversionCrossOdds(true),
    // The round-2 review: the no-crossing block's odds line, pointing the other way, both arms.
    healthConversionNoneOdds: `${slots.healthConversionNoneOdds(true)} ${slots.healthConversionNoneOdds(false)}`,
    irmaaStepNowBase: slots.irmaaStepNowBase('4,900'),
    irmaaStepNowSurcharged: slots.irmaaStepNowSurcharged('7,300', '2,400'),
    // Sampled on the EACH-OF-YOU arm (2026-09-14): two figures, both under "about ~$" — the two-of-you
    // arm is the older, shorter sentence and shares every hedge word.
    // With and without the bill's sentence (council wf_5bb94d33-81d: the printed year before the first Medicare year).
    irmaaStepNext: [
      slots.irmaaStepNext(2026, '218,000', '150,000', '68,000', '1,100', '2,300', false),
      slots.irmaaStepNext(2028, '232,900', '86,800', '146,100', '1,600', '3,300', false, 2030),
      // A part year's bill (someone turns 65 in it, their birth month in): its own price, one on Medicare and two.
      slots.irmaaStepNext(2028, '232,900', '86,800', '146,100', '1,600', '3,300', false, 2030, { year: 2030, addFormatted: '1,000', months: 7, bothEnrolled: false }),
    ].join(' '),
    // Its marketplace-year twin (council wf_cab79ec0-d53): both odds states, both pointer states, both enrolled arms.
    irmaaStepNextLimitFirst: [
      slots.irmaaStepNextLimitFirst(2030, '83,900', null, false, '232,700', '1,700', '3,400', false),
      slots.irmaaStepNextLimitFirst(2030, '83,900', 6, true, '232,700', '1,700', '3,400', true),
      slots.irmaaStepNextLimitFirst(2028, '83,900', 7, false, '232,900', '1,600', '3,300', false, 2030),
      slots.irmaaStepNextLimitFirst(2026, '84,600', null, 'part', '230,000', '1,200', '2,400', true, null, { year: 2028, addFormatted: '1,300', months: 13, bothEnrolled: true }),
    ].join(' '),
    // Its no-limit twin (the step-card Caddie card, b9-cloud-28): both enrolled arms, with and without the bill's sentence.
    irmaaStepNextDiscountShrinks: [
      slots.irmaaStepNextDiscountShrinks(2028, '232,900', '1,600', '3,300', false, 2030),
      slots.irmaaStepNextDiscountShrinks(2027, '232,600', '1,200', '2,500', true),
    ].join(' '),
    irmaaStepCrossedLater: [
      slots.irmaaStepCrossedLater(2030, { formatted: '622,500', entered: false }, 2032, '16,900', 2),
      slots.irmaaStepCrossedLater(2025, { formatted: '300,000', entered: true }, 2027, '2,400', 0),
      slots.irmaaStepCrossedLater(2030, null, 2032, '16,900', 1),
    ].join(' '),
    // The two-figure premium card (council 2026-09-13) — every figure-carrying arm rendered, so the
    // require-hedge sweep reaches each surcharge state, the on-ramp span, and the extras carve-out.
    irmaaStepEraStart: slots.irmaaStepEraStart('5,800', 6, 2032),
    irmaaStepOnRampSpan: slots.irmaaStepOnRampSpan(2, '2,700', 4, 2030),
    irmaaStepOnRampOpen: slots.irmaaStepOnRampOpen('2,700'),
    irmaaStepSurchargeOnRampOnly: slots.irmaaStepSurchargeOnRampOnly('3,500', '800', '5,800'),
    irmaaStepSurchargeEraOnly: slots.irmaaStepSurchargeEraOnly('7,400', '1,600', '2,700'),
    irmaaStepSurchargeBoth: slots.irmaaStepSurchargeBoth('3,500', '800', '7,400', '1,600'),
    irmaaStepSurchargeOf: slots.irmaaStepSurchargeOf('3,500', '800'),
    irmaaStepExtrasAdd: slots.irmaaStepExtrasAdd('5,900'),
    irmaaStepExtrasAddBoth: slots.irmaaStepExtrasAddBoth('5,900', '2,900'),
    irmaaStepExtrasAddEraOnly: slots.irmaaStepExtrasAddEraOnly('5,900'),
    irmaaStepExtrasAddOne: slots.irmaaStepExtrasAddOne('2,900'),
    healthFigPerYear: slots.healthFigPerYear('8,900'),
    healthFigRoom: slots.healthFigRoom('19,500'),
    healthFigRoomIn: slots.healthFigRoomIn('16,600', 2031),
    healthFigPast: slots.healthFigPast('6,300'),
    healthFigBlock: slots.healthFigBlock('13,300', '20,000'),
    healthConversionWorking: slots.healthConversionWorking(2026),
    healthConversionUnworked: slots.healthConversionUnworked(2026),
    healthConversionWorkingYears: slots.healthConversionWorkingYears('from 2026 to 2029'),
    healthConversionUnworkedYears: slots.healthConversionUnworkedYears('from 2026 to 2029'),
    healthConversionLineDiscount: [slots.healthConversionLineDiscount('2026 to 2031', true, '600', '9,700'), slots.healthConversionLineDiscount('2026', false, '8,400', '8,400')].join(' '),
    healthFigCents: slots.healthFigCents(22),
    healthFigStepAdd: slots.healthFigStepAdd('1,100'),
    healthFigStepAddEach: slots.healthFigStepAddEach('1,100'),
    healthFigStepAddIn: slots.healthFigStepAddIn('1,300', 2028),
    // F10 — the R19 ceiling errors quote the statutory limit (pre-formatted by intake).
    errContributionCeiling: slots.errContributionCeiling('32,250'),
    errAdditionsCeiling: slots.errAdditionsCeiling('83,250'),
    // U17 §S1 — the Roth start's past-year refusal quotes the earliest startable year.
    errRothStartPast: slots.errRothStartPast('2026'),
    errOneTimeYearRange: slots.errOneTimeYearRange('2026', '2088'),
    errDepositStepCeiling: slots.errDepositStepCeiling('2030', '24,413', '2026'),
    errDepositStepAdditions: slots.errDepositStepAdditions('2030', '71,200', '2026'),
    payStepOverAtWork: slots.payStepOverAtWork('Alex’s', 2028, true) + ' ' + slots.payStepOverAtWork('your', 2028, false),
  payStepOverIra: slots.payStepOverIra(2028, true) + ' ' + slots.payStepOverIra(2028, false),
  payStepOver: slots.payStepOver('Alex’s', 2028),
  depositStepLegend: slots.depositStepLegend(1),
    depositStepDelete: [slots.depositStepDelete(2030, 1), slots.depositStepDelete(undefined, 1)].join('. '),
    depositStepLimit: slots.depositStepLimit('Alex', '$24,413', slots.profileLimitFamilyPlan(), 2030, 2026),
    depositStepRowsHelp: slots.depositStepRowsHelp(2026),
    depositStepShortOne: slots.depositStepShortOne(2030, '4,200'),
    depositStepShortMany: [slots.depositStepShortMany(2030, 2033, 4, '4,200'), slots.depositStepShortMany(2030, 2033, 2, '4,200')].join(' '),
    profileDepositFrom: slots.profileDepositFrom(2030),
    profileDepositFromBoth: [slots.profileDepositFromBoth('$9,000', '$500', true), slots.profileDepositFromBoth('$9,000', '$500', false)].join('. '),
    trayDepositUntil: slots.trayDepositUntil(2030),
    workbenchRailRefusedOverLimitIn: slots.workbenchRailRefusedOverLimitIn('2030'),
    balancesMovePay: slots.balancesMovePay(['Alex’s', 'Sam’s'], 2028) + ' ' + slots.balancesMovePay(['your'], 2028),
  balancesMoveDeposits: [slots.balancesMoveDeposits(['your HSA'], 2027), slots.balancesMoveDeposits(['Alex’s 401(k)', 'your HSA'], 2027)].join(' '),
    balancesMoveWhatIfs: [slots.balancesMoveWhatIfs(['Save more'], 2030), slots.balancesMoveWhatIfs(['Save more', 'Stop at 60'], 2030)].join(' '),
    errOneTimeYearFrom: slots.errOneTimeYearFrom('2026'),
    // Gap 5's U10: a home sale's kept money above what it sells for, that figure named.
    errOneTimeKeptAboveSoldFor: slots.errOneTimeKeptAboveSoldFor('1,100,000'),
    // …and its year, in the sale's own words ("the year it closes"; the U10 review).
    errOneTimeSaleYearRange: slots.errOneTimeSaleYearRange('2026', '2088'),
    errOneTimeSaleYearFrom: slots.errOneTimeSaleYearFrom('2026'),
    // Gap 5's U4: the inheritance or gift drawer, card and gate, every arm that carries words of its own.
    oneTimeYearHelp: slots.oneTimeYearHelp(2026, 2080),
    oneTimeArrivedLegend: slots.oneTimeArrivedLegend(2026),
    oneTimeLeftToLegend: slots.oneTimeLeftToLegend('Sam', false, 'Alex'),
    oneTimeLeftToHelp: slots.oneTimeLeftToHelp('you', true),
    oneTimeLeftToYes: slots.oneTimeLeftToYes('Alex'),
    oneTimeComesIn: slots.oneTimeComesIn('250,000', 2030),
    oneTimeReadBack: slots.oneTimeReadBack('250,000', 2030, '281,400'),
    oneTimeFlagSaved: slots.oneTimeFlagSaved(2028),
    stalenessOneTimeLine: slots.stalenessOneTimeLine('Mom’s estate', '250,000', 2027, 2028, false),
    // Gap 5's U10 (and its review): a home sale at the gate, of its tax when it counts $0 kept, else "say it had closed".
    stalenessOneTimeClosedLine: slots.stalenessOneTimeClosedLine('Selling the house', 2027, 2028),
    stalenessSaleKeptNoneLine: slots.stalenessSaleKeptNoneLine('Selling the house', 2027, 2028),
    stalenessSaleOpenInYearLine: slots.stalenessSaleOpenInYearLine('Selling the house', '450,000', 2028),
    stalenessSaleOpenBeforeLine: slots.stalenessSaleOpenBeforeLine('Selling the house', '450,000', 2027, 2028),
    stalenessSaleBeforePlanLine: [slots.stalenessSaleBeforePlanLine('Selling the house', 2026, 2027, false, true), slots.stalenessSaleBeforePlanLine('Selling the house', 2026, 2027, true, true), slots.stalenessSaleBeforePlanLine('Selling the house', 2026, 2027, false, false)].join(' '),
    // Gap 5's U11: a home sale's card, drawer read-back, flags and Settings line, at the homesale seed's figures.
    homeSaleClosedIn: slots.homeSaleClosedIn(2028),
    homeSaleTaxCounted: slots.homeSaleTaxCounted(2028),
    homeSaleTileKept: slots.homeSaleTileKept('$450,000'),
    homeSaleClosedLegend: slots.homeSaleClosedLegend(2028),
    homeSaleReadBackKept: slots.homeSaleReadBackKept('450,000', 2030, '510,400'),
    homeSaleReadBackClosed: slots.homeSaleReadBackClosed(2028, false),
    homeSaleGainLine: slots.homeSaleGainLine(2030, '1,247,700', false, '250,000', '997,700'),
    homeSaleLeftOutLine: slots.homeSaleLeftOutLine('500,000', '497,700', 2030),
    homeSaleSurvivorLine: slots.homeSaleSurvivorLine(2029, '250,000', '747,700'),
    homeSaleNotMainLine: slots.homeSaleNotMainLine('997,700', 2030),
    homeSaleTwoYearLine: slots.homeSaleTwoYearLine('997,700', 2030),
    homeSaleStateSamePart: slots.homeSaleStateSamePart('North Carolina'),
    homeSaleStateNoneOfMainHome: slots.homeSaleStateNoneOfMainHome('Pennsylvania'),
    homeSaleStateAll: slots.homeSaleStateAll('Pennsylvania'),
    homeSaleStateNoIncomeTax: slots.homeSaleStateNoIncomeTax('Florida'),
    homeSaleHousingLine: [
      slots.homeSaleHousingLine({ first: 2026, last: 2060, sold: 2031, closed: false, expenses: 'both' }),
      slots.homeSaleHousingLine({ first: 2026, last: 2060, sold: 2031, closed: false, expenses: 'both', costs: { before: '24,000', after: '14,000', ownPurchases: true } }),
      slots.homeSaleHousingLine({ first: 2026, last: 2060, sold: null, closed: false, expenses: 'retired', costs: { before: '24,000', after: '0' } }),
      slots.homeSaleHousingLine({ first: 2026, last: 2060, sold: 2026, closed: true, expenses: 'retired' }),
    ].join(' '),
    homeSalePaysLoan: [slots.homeSalePaysLoan('Mortgage', '250,000', false), slots.homeSalePaysLoan('Mortgage', '250,000', true)].join(' '),
    loanLumpBySale: [slots.loanLumpBySale(2031, '279,163', 'Selling the house', null), slots.loanLumpBySale(2031, '279,163', 'Selling the house', '9,000')].join(' '),
    cashFlowsSalePaysLoan: [slots.cashFlowsSalePaysLoan(['Mortgage'], false), slots.cashFlowsSalePaysLoan(['Mortgage'], true)].join(' '),
    afterRunOutPayoffMissed: [slots.afterRunOutPayoffMissed([2046], 1), slots.afterRunOutPayoffMissed([2046, 2048], 2)].join(' '),
    cashFlowsLoanBalancesMissed: [slots.cashFlowsLoanBalancesMissed(['Mortgage'], 2046), slots.cashFlowsLoanBalancesMissed(['Mortgage', 'Second loan'], 2046)].join(' '),
    cashFlowsSaleMissesLoan: [slots.cashFlowsSaleMissesLoan(['Mortgage']), slots.cashFlowsSaleMissesLoan(['Mortgage', 'Second loan'])].join(' '),
    homeSaleDeletePassed: slots.homeSaleDeletePassed(2026),
    homeSaleLoansMoved: slots.homeSaleLoansMoved(['Mortgage'], 2034),
    homeSaleLoansEndFirst: slots.homeSaleLoansEndFirst(['Mortgage'], 2060),
    homeSaleLoansFreed: [slots.homeSaleLoansFreed(['Mortgage']), slots.homeSaleLoansFreed(['Mortgage', 'Home equity loan'])].join(' '),
    homeSaleClosedLoans: slots.homeSaleClosedLoans(['Mortgage', 'Car loan']),
    homeSaleAlsoKept: slots.homeSaleAlsoKept('350,000'),
    homeSaleNextOver: [slots.homeSaleNextOver('50,000', true), slots.homeSaleNextOver('50,000', false)].join(' '),
    homeSaleNextUnder: slots.homeSaleNextUnder('200,000'),
    oneTimeBeforePlan: slots.oneTimeBeforePlan(2027, 2026),
    homeSaleClosedBeforePlan: slots.homeSaleClosedBeforePlan(2027, 2026),
    homeSaleBeforePlanNext: slots.homeSaleBeforePlanNext('The house'),
    homeSaleBeforePlan: slots.homeSaleBeforePlan(2027, 2026),
    netWorthTodayPassedSale: slots.netWorthTodayPassedSale('The house', 2027),
    netWorthTodayBoughtAfter: slots.netWorthTodayBoughtAfter('The condo', 'The house'),
    netWorthTodayEntered: slots.netWorthTodayEntered('June 3, 2026'),
    netWorthColSale: slots.netWorthColSale('The house'),
    netWorthColNextOf: slots.netWorthColNextOf('The house'),
    netWorthRanOut: [slots.netWorthRanOut(2045, true), slots.netWorthRanOut(2045, false)].join(' '),
    netWorthBoughtAfter: slots.netWorthBoughtAfter('The condo', 2031, 'The house'),
    netWorthSaleLeftOut: slots.netWorthSaleLeftOut('The house', 2045),
    netWorthKeptByWhatIf: slots.netWorthKeptByWhatIf('The house'),
    netWorthNextMissing: slots.netWorthNextMissing(2031),
    netWorthUnplaced: [slots.netWorthUnplaced(2031, 'The house', '$200,000', false), slots.netWorthUnplaced(2050, 'Your home', '$100,000', true, true)].join(' '),
    netWorthLoanBlank: slots.netWorthLoanBlank('Mortgage'),
    netWorthLoansUnpaid: slots.netWorthLoansUnpaid(2045),
    netWorthChartWords: slots.netWorthChartWords(2026, '~$1,000,000', 2052, '~$900,000'),
    homeSaleKeptHelpLoans: slots.homeSaleKeptHelpLoans(['Mortgage', 'Car loan'], ['Mortgage'], 2030),
    homeSaleLoanRunsPast: slots.homeSaleLoanRunsPast('Mortgage', 2030),
    homeSaleLoanReadAfter: slots.homeSaleLoanReadAfter('Mortgage', 2026, 2027),
    loanCountsPaid: slots.loanCountsPaid('Mortgage', 2026),
    homeSaleFlagOpenBefore: slots.homeSaleFlagOpenBefore(2028),
    homeSaleFlagOpenInYear: slots.homeSaleFlagOpenInYear(2028),
    homeSaleFlagTax: slots.homeSaleFlagTax(2028),
    settingsOneTimeSaleLine: slots.settingsOneTimeSaleLine('500,000', '250,000'),
    assumptionInvestmentTaxLine: slots.assumptionInvestmentTaxLine('3.8', '250,000', '200,000'),
    // The yearly yield build's U5: Settings' "Interest and dividends" row (fed the table's as-of date), the account drawer's
    // 1099 section and its dollar sentence, and the estimate line on the marketplace and Medicare readouts.
    // The U6 fix round: the row names the mix and the three yields (M4, M5, M30), the sentence names its mix, its rate and
    // its misses, the typed sentence its parts and scaling (M11), the partial sentences keep a figure (M12), the readout
    // lines quote the drawer's figure (M6) and the typed line names the forms (M10).
    assumptionYieldLine: [slots.assumptionYieldLine('December 1, 2026', { stock: '61', bond: '32', cash: '7' }, { stock: '1.08', bond: '4.2', cash: '3.66' }), slots.assumptionYieldLine('December 1, 2026', { stock: '61', bond: '32', cash: '7' }, { stock: '1.08', bond: '4.2', cash: '3.66' }, 2040)].join(' '),
    yieldFormHeading: slots.yieldFormHeading(2025),
    yieldFormBalanceLabel: slots.yieldFormBalanceLabel(2025),
    yieldFormBalanceHelp: slots.yieldFormBalanceHelp(2025),
    accountYieldEstimate: slots.accountYieldEstimate({ amount: '20,400', mix: { stock: '61', bond: '32', cash: '7' } }),
    yieldFormBankBalanceHelp: slots.yieldFormBankBalanceHelp(2025),
    healthPricesStateAverage: slots.healthPricesStateAverage('Pennsylvania'),
    healthPriceList: ([null, { possessive: 'Sam’s', mid: 'Sam' }, { possessive: 'your', mid: 'you' }] as const).flatMap((only) => [true, false].map((average) => slots.healthPriceList({ place: 'Pennsylvania', average, year: 2027, monthly: '1,329', only, agesIn: 2026 }))).join(' '),
    healthPriceTakenBack: slots.healthPriceTakenBack(2026),
    healthPricesCarried: [
      slots.healthPricesCarried({ from: 2026, to: 2027, plan: '1,500', benchmark: '1,400', readOnly: false }),
      slots.healthPricesCarried({ from: 2026, to: 2027, plan: '1,500', benchmark: null, readOnly: false }),
      slots.healthPricesCarried({ from: 2026, to: 2027, plan: null, benchmark: '1,400', readOnly: true }),
    ].join(' '),
    profilePricesCarried: ([['1,100', '1,000'], ['1,100', null], [null, '1,000']] as const).map(([plan, benchmark]) => slots.profilePricesCarried({ from: 2026, to: 2027, plan, benchmark })).join(' '),
    healthCoverPriceCarried: [true, false].map((readOnly) => slots.healthCoverPriceCarried({ from: 2026, to: 2027, price: '950', readOnly })).join(' '),
    profileCoverCarried: [
      slots.profileCoverCarried({ from: 2026, to: 2027, covers: [{ possessive: 'your', price: '950' }] }),
      slots.profileCoverCarried({ from: 2026, to: 2027, covers: [{ possessive: 'Alex’s', price: '950' }, { possessive: 'Sam’s', price: '420' }] }),
    ].join(' '),
    healthPricesCounty: slots.healthPricesCounty('Wake'),
    healthQuoteWho: slots.healthQuoteWho(2026),
    healthQuoteWhoBoth: slots.healthQuoteWhoBoth(2027),
    healthPricesCarriedPart: ([true, false] as const).flatMap((readOnly) => (['both', 'plan', 'benchmark'] as const).map((which) => slots.healthPricesCarriedPart(2027, 2028, which, readOnly))).join(' '),
    profilePricesCarriedPart: (['both', 'plan', 'benchmark'] as const).map((which) => slots.profilePricesCarriedPart(2027, 2028, which)).join(' '),
    healthQuoteKff: slots.healthQuoteKff(2026),
    healthQuoteKffOne: slots.healthQuoteKffOne(2026),
    workingCostForOne: slots.workingCostForOne('58,500'),
    healthPricesTooYoung: slots.healthPricesTooYoung(2026),
    healthQuoteYear: slots.healthQuoteYear(2026, 2027),
    healthPriceChange: slots.healthPriceChange(2026),
    healthPriceBehindCost: [true, false].flatMap((average) => [true, false].map((other) => slots.healthPriceBehindCost('Pennsylvania', average, other))).join(' '),
    healthQuoteWhoOnly: [{ mid: 'Alex', possessive: 'Alex’s' }, { mid: 'you', possessive: 'your' }].map((p) => slots.healthQuoteWhoOnly(p, 2026)).join(' '),
    healthCoverHeadingOf: slots.healthCoverHeadingOf('Alex'),
    workingCostPretaxLabel: [slots.workingCostPretaxLabel('Alex', true), slots.workingCostPretaxLabel('Alex', false)].join(' '),
    profileCoverOf: [slots.profileCoverOf('Sam’s', false), slots.profileCoverOf('your', true)].join(' '),
    profileCoverPriced: [copy.healthCoverFormer, copy.healthCoverFull].map((plan) => slots.profileCoverPriced(plan, slots.workbenchFactPerMonth('420'))).join(' '),
    profileCoverCobraOver: slots.profileCoverCobraOver('$950 a month'),
    profileCoverCobra: slots.profileCoverCobra(slots.workbenchFactPerMonth('950')),
    profilePricesFromB9: ([null, 'plan', 'benchmark'] as const).flatMap((typed) => [true, false].map((average) => slots.profilePricesFromB9({ place: 'Wake County', average, year: 2027, typed }))).join(' '),
    marketplacePricesOverdue: slots.marketplacePricesOverdue(2027),
    accountYieldEstimateBank: slots.accountYieldEstimateBank('300'),
    accountYieldTyped: slots.accountYieldTyped(2025, '25,100'),
    accountYieldPartialEstimate: slots.accountYieldPartialEstimate('20,400'),
    accountYieldPartialSaved: slots.accountYieldPartialSaved(2025, '25,100', '20,400'),
    yieldEstimateLine: slots.yieldEstimateLine('Sam’s', '300,000', '6,800'),
    yieldTypedLine: slots.yieldTypedLine('Alex’s', null, 2025, '25,100'),
    errYieldFormBalanceUnder: slots.errYieldFormBalanceUnder('1'),
    settingsHomeSaleValue: slots.settingsHomeSaleValue('Selling the house', 2030, '450,000'),
    // P3·U12 — the AssumptionPanel's market disclosure figures (read from productionMarket
    // at render; the % strings arrive pre-formatted — the templates stay numeral-free).
    assumptionMarketStocks: [slots.assumptionMarketStocks('5%', '18%'), slots.assumptionMarketStocks('5%', '18%', '4.69%')].join(' '),
    assumptionMarketBonds: [slots.assumptionMarketBonds('1%', '6%'), slots.assumptionMarketBonds('1%', '6%', '0.7%')].join(' '),
    assumptionMarketCosts: [slots.assumptionMarketCosts(null, false), slots.assumptionMarketCosts('0%', false), slots.assumptionMarketCosts('0.3%', true)].join(' '),
    assumptionMarketCash: slots.assumptionMarketCash('0.7%'),
    assumptionMarketInflation: slots.assumptionMarketInflation('3%'),
    // P3·U13 — the re-entry read-back + the date answer's wall-time framing.
    reentryBenefitMonthly: slots.reentryBenefitMonthly('2,000'),
    reentryElapsedYears: slots.reentryElapsedYears(3),
    stalenessBudgetLine: slots.stalenessBudgetLine(2028),
    stalenessPricing: slots.stalenessPricing(`${copy.stalenessPricingTax} and ${copy.stalenessPricingMedicare}`, true),
    stalenessPricingMany: slots.stalenessPricingMany(`${copy.stalenessMethodTax}, ${copy.stalenessMethodStateTax} and ${copy.stalenessMethodMedicare}`),
    dateInYearsAnchored: slots.dateInYearsAnchored(7, 2033),
    dateInYearsPast: slots.dateInYearsPast(2031),
    dateInYearsNow: slots.dateInYearsNow(2026),
    // The floor line's anchored/arrived arms (ultramode 2026-07-09 — one screen, one time base).
    // At the ceiling's odds, the widest a crowned floor prints; each arrived arm hedged at the window's edge and not.
    dateFloorCoveredAnchored: slots.dateFloorCoveredAnchored(2036, slots.dateFloorOdds(10), true),
    dateFloorCoveredPast: [slots.dateFloorCoveredPast(2036, slots.dateFloorOdds(10), true), slots.dateFloorCoveredPast(2031, slots.dateFloorOdds(10), false)].join(' '),
    dateFloorCoveredNow: [slots.dateFloorCoveredNow(2036, slots.dateFloorOdds(10), true), slots.dateFloorCoveredNow(2026, slots.dateFloorOdds(10), false)].join(' '),
    // Act-4 · U16 §S3 — the delta-as-hero + skew + state-cert slots (control-swept by their prefixes;
    // the require-hedge control sweep below reaches these rendered samples). Figures pre-formatted.
    recDeltaLeaveMore: slots.recDeltaLeaveMore('48,000'),
    // The pay-less-tax hero's TWO arms (build spec D7, HIS words 2026-10-05): the PRICED arm (all-in —
    // tax + health-insurance premiums) and the UNPRICED arm (today's tax-only words, defence-in-depth).
    recDeltaPayLessTax: slots.recDeltaPayLessTax('12,000'),
    recDeltaPayLessTaxUnpriced: slots.recDeltaPayLessTaxUnpriced('12,000'),
    recSkewMedian: slots.recSkewMedian('230,000'),
    // The median-advantage increment (2026-07-23): the hero's typical-future qualification arms.
    recDeltaTypical: slots.recDeltaTypical('48,000', '9,000'),
    recDeltaTypicalNone: slots.recDeltaTypicalNone('48,000'),
    recDeltaTypicalBehind: slots.recDeltaTypicalBehind('48,000', '9,000'),
    recHoldStateCert: slots.recHoldStateCert('North Carolina'),
    // Act-4 · U16 §S3b — the heir-bracket disclosure, control-scoped (recDisc* ⇒ require-hedge-swept). The viz aria
    // sentence (`recDeltaVizAria`) retired with RecommendationViz (Act 6 · RC8).
    recDiscHeirBracket: slots.recDiscHeirBracket('24'),
    assumptionHeirBracketOption: slots.assumptionHeirBracketOption('24'),
    recommendRecordSavedIn: slots.recommendRecordSavedIn(2026),
    // The pay check's W step, money picture and panel row (U8) — one representative render each.
    workingCostStaleQuote: slots.workingCostStaleQuote('84,000', '90,000'),
    workingCostStaleQuoteGone: slots.workingCostStaleQuoteGone('84,000'),
    workingCostStaleLeansBetter: slots.workingCostStaleLeansBetter('84,000'),
    workingCostStaleStateConfirmed: slots.workingCostStaleStateConfirmed('84,000'),
    workingCostStaleStateEntered: slots.workingCostStaleStateEntered('90,000'),
    workingCostStaleBoth: slots.workingCostStaleBoth('84,000', '90,000'),
    workingCostStaleBothGone: slots.workingCostStaleBothGone('84,000'),
    workingCostStaleKeptQuote: slots.workingCostStaleKeptQuote('84,000', '90,000'),
    workingCostStaleStateKept: slots.workingCostStaleStateKept('84,000'),
    workingCostStaleKeptBoth: slots.workingCostStaleKeptBoth('84,000', '90,000'),
    workingCostKeepMonthly: slots.workingCostKeepMonthly('7,500'),
    workingCostKeepYearly: slots.workingCostKeepYearly('90,000'),
    errWorkingCostStaleBelowQuote: slots.errWorkingCostStaleBelowQuote('84,000', '90,000'),
    errWorkingCostStaleKeep: slots.errWorkingCostStaleKeep(slots.workingCostKeepYearly('84,000')),
    workingCostBelowMedical: slots.workingCostBelowMedical('6,000', '8,000'),
    workingLedgerLead: slots.workingLedgerLead(2026),
    workingLedgerLeadAged: slots.workingLedgerLeadAged(2026),
    workingLedgerAmount: slots.workingLedgerAmount('150,000'),
    workingLedgerOutflow: slots.workingLedgerOutflow('11,475'),
    workingLedgerSsHeldBack: slots.workingLedgerSsHeldBack('9,763'),
    workingLedgerSsHeldBackAtMost: slots.workingLedgerSsHeldBackAtMost('5,780', 'Sam’s birth month'),
    workingLedgerHeldBackNoteUntilBirthMonth: slots.workingLedgerHeldBackNoteUntilBirthMonth('Sam’s birth month'),
    workingLedgerLaterAtMost: slots.workingLedgerLaterAtMost('both birth months'),
    workingLedgerIncomeTaxInvestment: slots.workingLedgerIncomeTaxInvestment('30,000'),
    workingLedgerMedicareSurcharge: slots.workingLedgerMedicareSurcharge('1,036'),
    workingLedgerMonthlyEcho: slots.workingLedgerMonthlyEcho('7,000'),
    workingLedgerMonthlyPlain: slots.workingLedgerMonthlyPlain('7,000'),
    workingLedgerLaterYear: slots.workingLedgerLaterYear(2029),
    workingLedgerLaterRun: slots.workingLedgerLaterRun(2030, 2033),
    workingLedgerLaterLeftOver: slots.workingLedgerLaterLeftOver('1,200'),
    workingLedgerLaterShort: slots.workingLedgerLaterShort('3,200'),
    workingLedgerLaterShortEach: slots.workingLedgerLaterShortEach('3,200'),
    workingLedgerLaterShortRange: slots.workingLedgerLaterShortRange('3,100', '3,400'),
    workingLedgerStillShortSince: slots.workingLedgerStillShortSince(2026),
    workingLedgerLeftOverFigure: slots.workingLedgerLeftOverFigure('16,985'),
    workingLedgerLeftOverFigureAt: slots.workingLedgerLeftOverFigureAt('84,000', '26,985'),
    workingLedgerLeftOverWaitingShort: slots.workingLedgerLeftOverWaitingShort('105,000', 2026, 2032, TWO_SHORT, true),
    workingLedgerLeftOverWaitingShortUpdate: slots.workingLedgerLeftOverWaitingShortUpdate('105,000', 2026, false),
    workingCostStaleSeatShortLean: slots.workingCostStaleSeatShortLean('84,000', false),
    workingCostStaleSeatLaterShort: slots.workingCostStaleSeatLaterShort('105,000', 2029, 2032, TWO_SHORT, '84,000', true),
    workingLedgerLeftOverCheck: slots.workingLedgerLeftOverCheck('16,985', '20,000', '36,985'),
    workingLedgerLeftOverCheckNoDeposits: slots.workingLedgerLeftOverCheckNoDeposits('16,985'),
    workingLedgerLeftOverSavedLine: slots.workingLedgerLeftOverSavedLine('16,985'),
    workingLedgerLeftOverRoseLine: slots.workingLedgerLeftOverRoseLine('16,985', '19,240'),
    workingLedgerLeftOverFellLine: slots.workingLedgerLeftOverFellLine('16,985', '15,985'),
    workingLedgerLeftOverRoseLineAt: slots.workingLedgerLeftOverRoseLineAt('84,000', '16,985', '26,985'),
    workingLedgerLeftOverFellLineAt: slots.workingLedgerLeftOverFellLineAt('86,000', '16,985', '14,985'),
    workingLedgerLeftOverAbsentLine: slots.workingLedgerLeftOverAbsentLine('16,985'),
    workingLedgerLeftOverSpentLine: slots.workingLedgerLeftOverSpentLine('16,985'),
    workingLedgerLeftOverNotSureLine: slots.workingLedgerLeftOverNotSureLine('16,985'),
    workingCostStaleLeftOverYearsCheaper: slots.workingCostStaleLeftOverYearsCheaper('84,000'),
    workingCostStaleLeftOverAnswered: slots.workingCostStaleLeftOverAnswered('16,985'),
    workingCostStaleAfterWork: [slots.workingCostStaleAfterWork('78,000', true, true), slots.workingCostStaleAfterWork('78,000', true, false, true)].join(' '),
    workingCostStaleLeftOverNoneUpdate: slots.workingCostStaleLeftOverNoneUpdate('16,985', '84,000'),
    workingCostStaleLeftOverNoneConfirm: slots.workingCostStaleLeftOverNoneConfirm('16,985', '84,000'),
    workingCostStaleLabelIf: slots.workingCostStaleLabelIf('90,000'),
    workingCostStaleLeftOverIfCapped: slots.workingCostStaleLeftOverIfCapped('5,985', 2026, '105,000', true),
    workingCostStaleLeftOverIfWhole: slots.workingCostStaleLeftOverIfWhole('21,537', 2026, '90,000', '16,985', true),
    workingCostStaleLeftOverGainYears: slots.workingCostStaleLeftOverGainYears(2026, 2028, 2033),
    workingCostStaleLeftOverIfFirstShort: slots.workingCostStaleLeftOverIfFirstShort(2026, '4,015', '105,000', '84,000', '16,985'),
    workingCostStaleLeftOverIfFirstShortRun: slots.workingCostStaleLeftOverIfFirstShortRun(2026, 2032, TWO_SHORT, '105,000', '84,000', '16,985', true),
    workingCostStaleLeftOverIfFirstNone: slots.workingCostStaleLeftOverIfFirstNone(2026, '100,985', '16,985'),
    workingCostStaleShortUntilUpdated: slots.workingCostStaleShortUntilUpdated('84,000'),
    workingCostStaleShortLaterYear: slots.workingCostStaleShortLaterYear(2029, '4,015', '84,000', true),
    workingCostStaleShortLaterYears: slots.workingCostStaleShortLaterYears(2029, 2032, TWO_SHORT, '84,000', true),
    // U11 walk 6's words (council `wf_22858e04-f7a`'s form): R2's gap lean, R3's "This answer now" for B, F6's why, F7's
    // what lowers the cap, R4's lower figure; the doors (the gate's heading, scope and route; the Result's last dt/dd);
    // the Keep condition above Keep.
    workingCostStaleLeftOverInflated: slots.workingCostStaleLeftOverInflated('84,000', '6,000', '90,000', true),
    workingCostStaleLeftOverNoneNow: slots.workingCostStaleLeftOverNoneNow('16,985', '84,000'),
    workingCostStaleNoSmallerAmount: slots.workingCostStaleNoSmallerAmount('90,000'),
    workingCostStaleEachDollar: slots.workingCostStaleEachDollar('90,000', '10,985'),
    workingCostStaleLowerAddsMore: slots.workingCostStaleLowerAddsMore('90,000', '10,985', '6,000', '16,985'),
    workingCostStaleLowerCountsMore: slots.workingCostStaleLowerCountsMore('16,985'),
    workingCostStaleDoorHeadingUpdate: slots.workingCostStaleDoorHeadingUpdate('84,000'),
    workingCostStaleDoorHeadingConfirm: slots.workingCostStaleDoorHeadingConfirm('84,000'),
    workingCostStaleDoorKeep: slots.workingCostStaleDoorKeep('Keep $7,000 a month'),
    workingCostKeepCondition: slots.workingCostKeepCondition('Keep $7,000 a month'),
    workingCostTotal: slots.workingCostTotal('7,900', '94,800'),
    workingCostLeaveOutLoans: slots.workingCostLeaveOutLoans(['Mortgage']),
    livingSpendNow: slots.livingSpendNow('7,000', true),
    workingCostStaleGateScopeUpdate: slots.workingCostStaleGateScopeUpdate('84,000'),
    workingCostStaleGateScopeConfirm: slots.workingCostStaleGateScopeConfirm('84,000'),
    workingCostTypedBelowGateScopeMoved: slots.workingCostTypedBelowGateScopeMoved('84,000'),
    workingCostStaleGateRoute: slots.workingCostStaleGateRoute('Update your figure'),
    workingCostStaleResultDoorUpdate: slots.workingCostStaleResultDoorUpdate('Update your figure'),
    workingCostStaleResultDoorConfirm: slots.workingCostStaleResultDoorConfirm('Confirm or change your figure'),
    workingCostUnfinished: [slots.workingCostUnfinished([copy.workingCostOwedPremiums]), slots.workingCostUnfinished([copy.workingCostOwedLines, copy.workingCostOwedMedical, copy.workingCostOwedPremiums])].join(' '),
    workingCostBelowSpending: slots.workingCostBelowSpending('84,000', '90,000'),
    workingCostBelowBudget: [slots.workingCostBelowBudget('84,000', '90,000'), slots.workingCostBelowBudget('84,000', '90,000', true)].join(' '),
    workingCostTypedBelowCounts: slots.workingCostTypedBelowCounts('This', '84,000', '90,000'),
    workingCostTypedBelowCountsBudget: [slots.workingCostTypedBelowCountsBudget('Your', '84,000', '90,000'), slots.workingCostTypedBelowCountsBudget('Your', '84,000', '90,000', true)].join(' '),
    workingCostTypedBelowAdds: slots.workingCostTypedBelowAdds('16,985'),
    workingCostTypedBelowLean: slots.workingCostTypedBelowLean('spending', '105,000', 'your'),
    workingCostTypedBelowSpanLabel: slots.workingCostTypedBelowSpanLabel(2026, 2028),
    workingCostTypedBelowSpanAtQuoteAdds: slots.workingCostTypedBelowSpanAtQuoteAdds(SPAN_RUN, TWO_CREDIT),
    workingCostTypedBelowSpanAtQuoteNothing: slots.workingCostTypedBelowSpanAtQuoteNothing(SPAN_RUN),
    workingCostTypedBelowSpanAdds: slots.workingCostTypedBelowSpanAdds(SPAN_ONE, { kind: 'one', figure: '16,985' }, false),
    workingCostTypedBelowSpanAddsNothing: slots.workingCostTypedBelowSpanAddsNothing(SPAN_YEAR),
    workingCostTypedBelowSpanBothAdd: slots.workingCostTypedBelowSpanBothAdd(SPAN_RUN, { kind: 'one', figure: '5,985' }),
    workingCostTypedBelowSpanBothNothing: slots.workingCostTypedBelowSpanBothNothing(SPAN_ONE),
    workingCostTypedBelowSpanShortNothing: slots.workingCostTypedBelowSpanShortNothing(SPAN_RUN, TWO_SHORT),
    workingCostTypedBelowSpanShortOut: slots.workingCostTypedBelowSpanShortOut(SPAN_RUN, { kind: 'one', figure: '8,185' }, true),
    workingCostTypedBelowSpanShort: slots.workingCostTypedBelowSpanShort(SPAN_YEAR, { kind: 'one', figure: '4,015' }),
    workingCostTypedBelowSpanStillShort: slots.workingCostTypedBelowSpanStillShort(SPAN_YEAR, { kind: 'one', figure: '15' }),
    workingCostTypedBelowSpanEven: slots.workingCostTypedBelowSpanEven(SPAN_YEAR),
    workingCostTypedBelowSpanLess: slots.workingCostTypedBelowSpanLess(SPAN_RUN, { kind: 'band', least: '19,722', most: '20,985' }, false, 2),
    workingCostTypedBelowSpanLessTwin: slots.workingCostTypedBelowSpanLessTwin(SPAN_ONE, { kind: 'one', figure: '6,000' }, 2),
    workingCostTypedBelowSpanSame: [SPAN_ONE, { ...SPAN_ONE, discountToo: true as const }].map((f) => slots.workingCostTypedBelowSpanSame(f, null)).join(' '),
    workingCostTypedBelowCapLeftOver: slots.workingCostTypedBelowCapLeftOver('spending', '5,985'),
    workingCostTypedBelowCapShort: slots.workingCostTypedBelowCapShort('budget', '4,015'),
    workingCostTypedBelowCapNone: slots.workingCostTypedBelowCapNone('spending'),
    workingCostTypedBelowSurvivorCharges: slots.workingCostTypedBelowSurvivorCharges(SURVIVOR_SPENDING, ['63,000', '67,500']),
    workingCostTypedBelowSurvivorWholeGap: slots.workingCostTypedBelowSurvivorWholeGap(SURVIVOR_BUDGET),
    workingCostTypedBelowSurvivorLess: slots.workingCostTypedBelowSurvivorLess(SURVIVOR_BUDGET, '15,000', null),
    workingCostEnteredPremiumLater: slots.workingCostEnteredPremiumLater('1,100'),
    stalenessLeftOverMoved: slots.stalenessLeftOverMoved('16,985', '27,537', '16,985'),
    stalenessLeftOverClause: slots.stalenessLeftOverClause('16,985', '27,537', '16,985'),
    stalenessLeftOverMovedAt: slots.stalenessLeftOverMovedAt('84,000', '16,985', '26,985', '16,985'),
    stalenessLeftOverClauseAt: slots.stalenessLeftOverClauseAt('84,000', '16,985', '26,985', '16,985'),
    workingLedgerEventClaim: slots.workingLedgerEventClaim('Sam'),
    workingLedgerEventSpousalStart: slots.workingLedgerEventSpousalStart('your spouse'),
    workingLedgerEventClaimFullYear: slots.workingLedgerEventClaimFullYear('Sam'),
    workingLedgerEventSpousalFullYear: slots.workingLedgerEventSpousalFullYear('your spouse'),
    workingLedgerEventMedicareStarts: slots.workingLedgerEventMedicareStarts('Sam'),
    workingLedgerEventTurns65: slots.workingLedgerEventTurns65('you'),
    workingLedgerEventCatchUpStepDown: slots.workingLedgerEventCatchUpStepDown('Alex'),
    workingLedgerEventPayUp: slots.workingLedgerEventPayUp('Alex'),
  workingLedgerEventPayDown: slots.workingLedgerEventPayDown('Alex'),
  workingLedgerEventDepositsUp: slots.workingLedgerEventDepositsUp('Alex'),
    workingLedgerEventDepositsDown: slots.workingLedgerEventDepositsDown('Alex'),
    workingLedgerEventDepositsLessPretax: slots.workingLedgerEventDepositsLessPretax('Alex'),
    workingLedgerEventIncomeStarts: slots.workingLedgerEventIncomeStarts('Sam'),
    workingLedgerEventIncomeEnds: slots.workingLedgerEventIncomeEnds('Sam'),
    workingLedgerEventLoanEnds: slots.workingLedgerEventLoanEnds('Car loan', 2030),
    workingLedgerEventLoanPaidOff: slots.workingLedgerEventLoanPaidOff('Mortgage'),
    workingLedgerLoanOn: slots.workingLedgerLoanOn(['Mortgage', 'Car loan']),
    assumptionWorkingCostConfirmed: slots.assumptionWorkingCostConfirmed('84,000'),
    assumptionWorkingCostConfirmedBudget: slots.assumptionWorkingCostConfirmedBudget('36,000'),
    assumptionWorkingCostEntered: slots.assumptionWorkingCostEntered('90,000'),
    assumptionWorkingCostKept: slots.assumptionWorkingCostKept('84,000'),
    assumptionWorkingCostStale: slots.assumptionWorkingCostStale('84,000'),
    // The year-by-year table (Act 5, U7).
    workbenchStrongWhat: [[], [{ name: null, year: 2035, meets: 1958 }], [{ name: 'Your plan', year: 2035, meets: 1958 }, { name: 'New what-if', year: 2060, meets: null }]].map((stops) => slots.workbenchStrongWhat({ from: 1926, through: 1995, start: 1949, end: 1978, years: 30, landsOn: 2026, stops })).join(' '),
    workbenchFlatWhat: [slots.workbenchFlatWhat('0.7%'), slots.workbenchFlatWhat('0.7%', true)].join(' '),
    workbenchCrashWhat: (['none', 'all', 'one'] as const).map((working) => slots.workbenchCrashWhat({ year: 2026, history: 1931, from: 1926, through: 1995, pct: 37, working })).join(' '),
    workbenchRoughWhat: slots.workbenchRoughWhat(1966, 1995, 30),
    // Section R of U10's fix round 2: one run still working, two that stop apart (one past the window, the guard), and
    // the page's pointer.
    workbenchRoughWhatWorking: [
      slots.workbenchRoughWhatWorking({ startYear: 1966, endYear: 1995, years: 30, landsOn: 2026, dropYear: 1973, dropLandsOn: 2033, stops: [{ name: null, stop: { kind: 'meets', stopYear: 2035, lastOfTwo: true, history: 1975, drop: 'after' } }], where: 'tab' }),
      slots.workbenchRoughWhatWorking({
        startYear: 1966,
        endYear: 1995,
        years: 30,
        landsOn: 2026,
        dropYear: 1973,
        dropLandsOn: 2033,
        stops: [
          { name: 'New what-if', stop: { kind: 'meets', stopYear: 2026, lastOfTwo: false, history: 1966, drop: 'before' } },
          { name: 'Your plan', stop: { kind: 'past', stopYear: 2058, lastOfTwo: false, windowEndsIn: 2055 } },
        ],
        where: 'page',
      }),
    ].join(' '),
    workbenchLivesOne: slots.workbenchLivesOne('you', true, 'your', 88),
    workbenchLivesTwo: slots.workbenchLivesTwo('Sam', false, 'Sam’s', 84, 'Alex', 92),
    workbenchStopsIn: [slots.workbenchStopsIn({ year: 2031 }), slots.workbenchStopsIn(TWO_STOPS)].join(' '),
    workbenchFloorTrack: [slots.workbenchFloorTrack(true), slots.workbenchFloorTrack(false)].join(' '),
    workbenchNoDate: [slots.workbenchNoDate({ year: 2041 }), slots.workbenchNoDate(TWO_STOPS)].join(' '),
    workbenchAged: slots.workbenchAged(2026),
    workbenchSourcePretaxOf: slots.workbenchSourcePretaxOf('your spouse'),
    workbenchAccountOf: slots.workbenchAccountOf('Sam’s', '401(k)'),
    inheritedIraOf: slots.inheritedIraOf('Sam’s', 2023),
    inheritedIraOfNth: slots.inheritedIraOfNth('Sam’s', 2023, 1, 2),
    inheritedNeedsHeirBirthYear: slots.inheritedNeedsHeirBirthYear('Alex’s'),
    inheritedFromSpouseLegend: slots.inheritedFromSpouseLegend('Alex'),
    inheritedDisabledLegend: slots.inheritedDisabledLegend('you', true),
    inheritedChildLegend: slots.inheritedChildLegend('Alex', false),
    inheritedTenYearsLegend: slots.inheritedTenYearsLegend('Alex', false, 1955, 1965),
    inheritedBirthHalfLegend: slots.inheritedBirthHalfLegend(1949),
    inheritedBeforeApril1Legend: slots.inheritedBeforeApril1Legend(2020),
    inheritedDecemberLabel: slots.inheritedDecemberLabel(2025),
    inheritedDecemberZero: slots.inheritedDecemberZero(2025),
    inheritedHasFigureLegend: slots.inheritedHasFigureLegend(2026),
    inheritedCustodianFigureLabel: slots.inheritedCustodianFigureLabel(2026),
    inheritedSharedLegend: slots.inheritedSharedLegend(2026, 2026),
    inheritedHasDeathYearLegend: slots.inheritedHasDeathYearLegend(2025, true),
    inheritedHasDeathYearHelp: slots.inheritedHasDeathYearHelp(2025, true, 2024),
    inheritedMovedInLegend: slots.inheritedMovedInLegend(2025),
    inheritedDecemberAllLabel: slots.inheritedDecemberAllLabel(2025),
    inheritedFirstYearTooHelp: slots.inheritedFirstYearTooHelp(2022),
    inheritedDeathYearLabel: slots.inheritedDeathYearLabel(2025, true),
    inheritedNamedLegend: slots.inheritedNamedLegend('Alex', false),
    inheritedRefuseShared: slots.inheritedRefuseShared(2026, 2026),
    inheritedTakenLabel: slots.inheritedTakenLabel(2026),
    inheritedMinimumsLegend: slots.inheritedMinimumsLegend(2025, 2026),
    inheritedDeathYearInTimeLegend: slots.inheritedDeathYearInTimeLegend(2022),
    inheritedEarlierYearLabel: slots.inheritedEarlierYearLabel(2026),
    inheritedLeftToLegend: slots.inheritedLeftToLegend('you', true),
    inheritedSplitLabel: slots.inheritedSplitLabel('Sam'),
    inheritedRefusePastEnd: slots.inheritedRefusePastEnd(2031),
    inheritedRefuseFigureMismatch: slots.inheritedRefuseFigureMismatch('7,350', 'Alex’s'),
    inheritedRefuseSplit: slots.inheritedRefuseSplit('Sam'),
    inheritedBirthYearRange: slots.inheritedBirthYearRange(1900, 2026),
    inheritedDiedAfterAsked: slots.inheritedDiedAfterAsked(2026),
    inheritedPaceYearOutside: slots.inheritedPaceYearOutside(2034, 2026, 2033),
    workbenchRolledIn: [slots.workbenchRolledIn(2049, 'Sam’s Traditional IRA'), slots.workbenchRolledIn(2049, 'Sam’s Traditional IRA', false)].join('; '),
    workbenchSourceTaxableOf: slots.workbenchSourceTaxableOf('Sam’s Brokerage account'),
    workbenchSourceRothOf: slots.workbenchSourceRothOf('Sam’s Roth IRA'),
    workbenchRowPurchases: [slots.workbenchRowPurchases('38,000', false), slots.workbenchRowPurchases('5,000', true)].join(' '),
    workbenchRowRmdMoved: slots.workbenchRowRmdMoved('4,210'),
    cashFlowsInheritedLastNote: slots.cashFlowsInheritedLastNote('Sam’s IRA inherited in 2023'),
    cashFlowsInheritedEmptiedNote: slots.cashFlowsInheritedEmptiedNote('Sam’s IRA inherited in 2023'),
    cashFlowsInheritedLeftNote: slots.cashFlowsInheritedLeftNote('your IRA inherited in 2023'),
    taxStratDetailsInheritedLeft: slots.taxStratDetailsInheritedLeft('Sam’s IRA inherited in 2023', 2041),
    cashFlowsInheritedMovedNote: slots.cashFlowsInheritedMovedNote('4,210', 'Sam’s IRA inherited in 2023'),
    cashFlowsInheritedAlreadyOut: slots.cashFlowsInheritedAlreadyOut('Sam’s IRA inherited in 2023'),
    cashFlowsInheritedMoved: slots.cashFlowsInheritedMoved('Sam’s IRA inherited in 2023'),
    mapsInheritedBooked: slots.mapsInheritedBooked('4,210', 'Sam’s IRA inherited in 2023'),
    cashFlowsOneTimeSaleItem: slots.cashFlowsOneTimeSaleItem('Selling the house'),
    mapsHomeSaleTaxed: slots.mapsHomeSaleTaxed('438,800'),
    workbenchRowIncomeSaved: slots.workbenchRowIncomeSaved('12,000'),
    workbenchRowIncomeSavedConverting: slots.workbenchRowIncomeSavedConverting('12,000'),
    workbenchRowNotKeptRetired: slots.workbenchRowNotKeptRetired('12,000'),
    workbenchRowNotKeptConverting: slots.workbenchRowNotKeptConverting('12,000'),
    workbenchRowNotKeptNoCredit: slots.workbenchRowNotKeptNoCredit('16,985'),
    workbenchRowNotKeptUnsaid: slots.workbenchRowNotKeptUnsaid('16,985'),
    workbenchRowNotKeptUnanswered: slots.workbenchRowNotKeptUnanswered('16,985'),
    workbenchRowNotKeptAskedWhere: slots.workbenchRowNotKeptAskedWhere(),
    savedRecordRankedAsEntered: [slots.savedRecordRankedAsEntered('Guardrails'), slots.savedRecordRankedAsEntered('Floor and Ceiling')].join(' '),
    savedPickRankedWithout: [slots.savedPickRankedWithout('Guardrails'), slots.savedPickRankedWithout('Floor and Ceiling')].join(' '),
    cashGrows: slots.cashGrows('0.7%'),
    cashBeforeSame: [slots.cashBeforeSame({ year: 2032 }), slots.cashBeforeSame({ year: 2032, last: { who: 'Sam', mid: 'Sam', year: 2034 } })].join(' '),
    cashBeforeMoved: slots.cashBeforeMoved({ year: 2031 }, { year: 2032 }),
    cashBeforeGained: slots.cashBeforeGained({ year: 2034 }),
    cashBeforeLost: slots.cashBeforeLost({ year: 2032 }),
    cashBeforeUnder: [slots.cashBeforeUnder('essentials', 2032, 2031), slots.cashBeforeUnder('full', null, 2033), slots.cashBeforeUnder('full', 2033, null), slots.cashBeforeUnder('essentials', 2031, 2031)].join(' '),
    cashBeforeOddsSame: slots.cashBeforeOddsSame('9 of 10'),
    cashBeforeOddsMoved: slots.cashBeforeOddsMoved('9 of 10', '8 of 10'),
    pickDatesSame: [slots.pickDatesSame({ year: 2032 }), slots.pickDatesSame({ year: 2032, last: { who: 'Sam', mid: 'Sam', year: 2034 } })].join(' '),
    pickDatesMoved: [slots.pickDatesMoved({ year: 2033 }, { year: 2032 }), slots.pickDatesMoved({ year: 2031, last: { who: 'Sam', mid: 'Sam', year: 2033 } }, { year: 2032, last: { who: 'Sam', mid: 'Sam', year: 2034 } })].join(' '),
    pickDatesGained: slots.pickDatesGained({ year: 2034 }),
    pickDatesLost: slots.pickDatesLost({ year: 2032 }),
    pickDatesUnder: [slots.pickDatesUnder('full', 2034, 2035), slots.pickDatesUnder('essentials', 2030, null), slots.pickDatesUnder('full', null, 2036)].join(' '),
    savedPickReadsLower: [slots.savedPickReadsLower('Guardrails', '7 of 10', '8 of 10'), slots.savedPickReadsLower('Floor and Ceiling', '9 of 10', slots.xOfTenAtCeiling())].join(' '),
    workbenchRowNotKeptWaiting: slots.workbenchRowNotKeptWaiting('16,985'),
    workbenchRowNotKeptAboveCap: slots.workbenchRowNotKeptAboveCap('3,000'),
    workbenchRowNotKeptAboveCapEach: slots.workbenchRowNotKeptAboveCapEach('3,000'),
    workbenchRowNotKeptAboveFirstYearEach: slots.workbenchRowNotKeptAboveFirstYearEach('3,000'),
    workbenchRowNotKeptAboveFirstYearPurchaseEach: slots.workbenchRowNotKeptAboveFirstYearPurchaseEach('3,000'),
    workbenchNoteThroughRising: [null, '600'].map((within) => slots.workbenchNoteThroughRising(slots.workbenchRowNotKeptNoCredit('16,985'), 2034, within, '15,000')).join(' '),
    futureFile: slots.futureFile(2026),
    futureBuys: slots.futureBuys('1,200,000', 2055, '600,000'),
    futureHundredBuys: slots.futureHundredBuys(2055, '50'),
    futureRate: [slots.futureRate('2.4', false), slots.futureRate('5.4', true)].join(' '),
    workbenchRowNotKeptAboveFirstYear: slots.workbenchRowNotKeptAboveFirstYear('2,000'),
    workbenchRowNotKeptAboveFirstYearPurchase: slots.workbenchRowNotKeptAboveFirstYearPurchase('2,000'),
    workbenchRowNotKeptAfterDeath: slots.workbenchRowNotKeptAfterDeath('9,400'),
    workbenchRowNotKeptRanOut: slots.workbenchRowNotKeptRanOut('16,985'),
    workbenchRowNotKeptPlanKeepsNone: slots.workbenchRowNotKeptPlanKeepsNone('16,985'),
    workbenchRailApplyLeftOverStartsCurrent: [
      slots.workbenchRailApplyLeftOverStartsCurrent('84,000', false, '16,985'),
      slots.workbenchRailApplyLeftOverStartsCurrent('84,000', true, '16,985'),
    ].join(' '),
    workbenchRowSurvivor: slots.workbenchRowSurvivor('Alex', false),
    workbenchRowRolledOver: slots.workbenchRowRolledOver('Sam’s', 'yours'),
    workbenchRoughSteadyFrom: slots.workbenchRoughSteadyFrom(1995),
    workbenchNoteThrough: [null, '600'].map((within) => slots.workbenchNoteThrough(slots.workbenchRowNotKeptNoCredit('16,985'), 2034, within)).join(' '),
    cashFlowsOther: slots.cashFlowsOther('Sam'),
    cashFlowsPayTaxed: slots.cashFlowsPayTaxed('Sam'),
    cashFlowsOtherTaxed: slots.cashFlowsOtherTaxed('Your spouse'),
    cashFlowsAgesKey: slots.cashFlowsAgesKey(['Sam', 'Alex']),
    cashFlowsYearNote: slots.cashFlowsYearNote(2031, copy.workbenchRowRanOut),
    cashFlowsRowMedicareWhileWorking: slots.cashFlowsRowMedicareWhileWorking('Sam’s', 'Alex', false, '5,700'),
    cashFlowsRowCoverWhileWorking: [slots.cashFlowsRowCoverWhileWorking('Sam’s', 'Alex', false, '5,700'), slots.cashFlowsRowCoverWhileWorking('your spouse’s', 'you', true, '5,700')].join(' '),
    typedLead: [slots.typedLead('Borderline', slots.withOdds('7 of 10'), null), slots.typedLead('On track', slots.withOddsAtCeiling(), 2028)].join(' '),
    typedStyledLead: [slots.typedStyledLead('Borderline', 'Guardrails', '7 of 10', null, { kind: 'differs', without: '6 of 10' }), slots.typedStyledLead('On track', 'Floor and Ceiling', '9 of 10', 2028, { kind: 'same' })].join(' '),
    typedStyleUnread: slots.typedStyleUnread('Guardrails'),
    probabilityRuleOddsUnread: slots.probabilityRuleOddsUnread('Guardrails'),
    typedEssentials: slots.typedEssentials(slots.withOdds('9 of 10')),
    typedStop: [slots.typedStop('table', { year: 2031 }), slots.typedStop('claims', TWO_STOPS), slots.typedStop('table', { year: 2031, passed: true }), slots.typedStop('figures', { ...TWO_STOPS, passed: true })].join(' '),
    typedStopOfRun: slots.typedStopOfRun('Your plan', { year: 2031 }),
    probabilityRuleDateFactsHeadingTyped: slots.probabilityRuleDateFactsHeadingTyped('Guardrails', 2031, slots.withOdds('7 of 10')),
    probabilityRuleDateFactsHeadingPassed: slots.probabilityRuleDateFactsHeadingPassed('Guardrails', slots.withOdds('7 of 10')),
    healthStopsTyped: [slots.healthStopsTyped({ year: 2031 }, null), slots.healthStopsTyped(TWO_STOPS, 'Guardrails'), slots.healthStopsTyped({ ...TWO_STOPS, passed: true }, 'Guardrails')].join(' '),
    cashFlowsRunStopsDated: slots.cashFlowsRunStopsDated('Your plan', { year: 2031 }),
    cashFlowsRunStopsNoDate: slots.cashFlowsRunStopsNoDate('Your plan', { year: 2041 }),
    cashFlowsRunStopsLever: slots.cashFlowsRunStopsLever('Work to 63', { year: 2033 }),
    cashFlowsRunStopsHeadline: [slots.cashFlowsRunStopsHeadline('Your plan', { year: 2033 }, 'Guardrails', true, 'table'), slots.cashFlowsRunStopsHeadline('Your plan', { year: 2036 }, 'Floor and Ceiling', false, 'tray')].join(' '),
    // Cash Flows → Maps (Act 6 · RC20).
    mapsYear: slots.mapsYear(2031, '65/63', 'working'),
    mapsKey: everyMarket((market) => slots.mapsKey(2031, '~$118,402', '~$118,400', market)),
    mapsRanOut: slots.mapsRanOut(2051),
    mapsRunsOut: slots.mapsRunsOut(2051),
    cashFlowsRowPayCovers: slots.cashFlowsRowPayCovers('7,700'),
    mapsConversion: slots.mapsConversion('25,000'),
    mapsIrmaa: slots.mapsIrmaa('6,120', '1,032'),
    mapsChartTitle: slots.mapsChartTitle(2031, 'Your plan'),
    mapsNodeWords: slots.mapsNodeWords('Spending', '~$84,000'),
    mapsLinkWords: slots.mapsLinkWords('Total inflows', 'Spending', '~$84,000'),
    mapsTotalWords: slots.mapsTotalWords('Total inflows', '~$118,402'),
    mapsYearSpoken: slots.mapsYearSpoken(2048, [{ mid: 'Alex', you: false, age: null }, { mid: 'Sam', you: false, age: 87 }], 'retired'),
    mapsApproxNote: slots.mapsApproxNote(2026),
    mapsStopsIn: slots.mapsStopsIn({ year: 2031 }),
    mapsNoDate: slots.mapsNoDate({ year: 2041 }),
    mapsAged: slots.mapsAged(2026),
    mapsFloorTrack: [slots.mapsFloorTrack(true), slots.mapsFloorTrack(false)].join(' '),
    // The facts page (Act 5, U8).
    workbenchFactsEditName: slots.workbenchFactsEditName('Social Security'),
    workbenchFactDollars: slots.workbenchFactDollars('88,000'),
    workbenchFactPerYear: slots.workbenchFactPerYear('150,000'),
    workbenchFactPerMonth: slots.workbenchFactPerMonth('2,450'),
    workbenchFactPerMonthAndYear: slots.workbenchFactPerMonthAndYear('12,500', '150,000'),
    workbenchFactSpendBudget: slots.workbenchFactSpendBudget('148,000'),
    workbenchFactSpendBudgetFirstYear: slots.workbenchFactSpendBudgetFirstYear('118,000'),
    workbenchFactSpendWithMedical: slots.workbenchFactSpendWithMedical(slots.workbenchFactSpendBudget('65,600'), '6,000'),
    workbenchFactPercent: slots.workbenchFactPercent('70'),
    workbenchFactOwned: slots.workbenchFactOwned('your spouse’s', 'pension'),
    workbenchFactLeftOverSaved: slots.workbenchFactLeftOverSaved('16,985'),
    workbenchFactOrder: slots.workbenchFactOrder(['Taxable', 'Pre-tax', 'Roth']),
    workbenchFactRoth: slots.workbenchFactRoth('40,000', 2027, false, 5),
    workbenchFactRothStretches: slots.workbenchFactRothStretches([slots.workbenchFactRoth('20,000', 2027, false, 3), slots.workbenchFactRothStretchLine(copy.conversionLineBracket22, 2032, 2034, [2032, 2033])]),
    workbenchFactRothStretchLine: [slots.workbenchFactRothStretchLine(copy.conversionLineBracket22, 2032, 2034, null), slots.workbenchFactRothStretchLine(copy.conversionLineBracket22, 2032, 2033, [])].join(' '),
    workbenchFactRothLine: [slots.workbenchFactRothLine(copy.conversionLineBracket22, [2026, 2027, 2028]), slots.workbenchFactRothLine(copy.conversionLineMarketplaceLimit, null), slots.workbenchFactRothLine(copy.conversionLineMarketplaceLimit, []), slots.workbenchFactRothLine(copy.conversionLineBracket10, [], [2026, 2027])].join(' '),
    workbenchFactExtrasToolFigure: slots.workbenchFactExtrasToolFigure('244'),
    budgetWindowHelpRetired: slots.budgetWindowHelpRetired(2026),
    budgetWindowYearIs: slots.budgetWindowYearIs(2029),
    taxStratHeirDefault: slots.taxStratHeirDefault('24'),
    // The lever rail (Act 5, U15).
    workbenchRailEven: [slots.workbenchRailEven('about 7 of 10 futures'), slots.workbenchRailEven('7 of 10', 'full'), slots.workbenchRailEven('7 of 10', 'floor')].join(' '),
    trayStopPerson: [slots.trayStopPerson('Sam', false), slots.trayStopPerson('You', true)].join(' '),
    trayStopsWindow: slots.trayStopsWindow(2026, 2036),
    trayStopsGap: slots.trayStopsGap(20),
    trayIncomePays: [slots.trayIncomePays('24,000', 65), slots.trayIncomePays('24,000', null), slots.trayIncomePays('24,000', 62, 65), slots.trayIncomePays('24,000', null, 65), slots.trayIncomePays('24,000', 62, 62)].join(' '),
    trayAccountPutIn: slots.trayAccountPutIn('7,000'),
    trayLoanPaymentOf: slots.trayLoanPaymentOf('Mortgage'),
    trayLoanYearOf: slots.trayLoanYearOf('Mortgage'),
    trayLoanMonthly: slots.trayLoanMonthly('1,798.65'),
    trayLoanEnds: slots.trayLoanEnds('2,300', 'January 2026', 'August 2043'),
    trayLoanYearDropped: slots.trayLoanYearDropped(2050),
    trayLoanPaymentLow: slots.trayLoanPaymentLow('1,798.65'),
    trayLoanYearLate: slots.trayLoanYearLate(2055),
    trayLoanYearPaid: slots.trayLoanYearPaid('2,300', 2043),
    trayLoanOldBalance: slots.trayLoanOldBalance(2027),
    trayLoanYearEnded: slots.trayLoanYearEnded(2024),
    trayLoanCharged: slots.trayLoanCharged(2026),
    trayLoanAdded: [slots.trayLoanAdded('450', null, 2031, false), slots.trayLoanAdded('450', 'September 2030', 2029, true)].join(' '),
    trayLoanWholeYear: slots.trayLoanWholeYear(2026),
    trayLoanOldStart: slots.trayLoanOldStart(2027),
    trayRefusedLoanOldStart: slots.trayRefusedLoanOldStart('Boat', 2027),
    loanRowStarts: slots.loanRowStarts('Both of you', 'September 2030'),
    loanRowToBorrow: slots.loanRowToBorrow('$25,000', 'Last payment in 2035'),
    errLoanStartPast: slots.errLoanStartPast('January 2027'),
    errLoanOldBalance: slots.errLoanOldBalance(2027),
    errLoanPayoffBeforeStart: slots.errLoanPayoffBeforeStart(2030),
    bpLoanStarts: slots.bpLoanStarts('September 2030', 'Last payment in 2035'),
    workingLedgerEventLoanStarts: slots.workingLedgerEventLoanStarts('Boat'),
    workingLedgerEventLoanMore: slots.workingLedgerEventLoanMore('Boat'),
    trayRefusedLoanPayment: slots.trayRefusedLoanPayment('Mortgage', '1,798.65'),
    trayRefusedLoanYear: slots.trayRefusedLoanYear('Mortgage', 2036),
    trayRefusedLoanYearPaid: slots.trayRefusedLoanYearPaid('Mortgage', 2043),
    trayRefusedLoanNever: slots.trayRefusedLoanNever('Mortgage'),
    trayRefusedLoanPassed: slots.trayRefusedLoanPassed('Mortgage', 2026, 2027),
    trayRefusedLoanEnded: slots.trayRefusedLoanEnded('Mortgage', 2026),
    trayPurchaseTwin: [slots.trayPurchaseTwin('Boat', '$25,000 once, in 2030'), slots.trayPurchaseTwin('Boat', slots.bpLineEveryTimes('25,000', 5, 4, 2045))].join(' '),
    trayRefusedPurchaseBefore: [slots.trayRefusedPurchaseBefore('Boat', 2026, false), slots.trayRefusedPurchaseBefore('Boat', 2026, true)].join(' '),
    trayRefusedPurchaseAfter: [slots.trayRefusedPurchaseAfter('Boat', 2075, false), slots.trayRefusedPurchaseAfter('Boat', 2075, true)].join(' '),
    trayRefusedLoanOldBalance: slots.trayRefusedLoanOldBalance('Mortgage', 2027),
    workbenchRailStopBoth: slots.workbenchRailStopBoth(2033),
    workbenchRailStopFirst: slots.workbenchRailStopFirst(2033),
    workbenchRailStopOne: slots.workbenchRailStopOne('Sam', false, 2033),
    workbenchRailStopOption: slots.workbenchRailStopOption(2031, true),
    workbenchRailPlanValue: slots.workbenchRailPlanValue('$84,000 a year'),
    workbenchRailPerYear: slots.workbenchRailPerYear('84,000'),
    workbenchRailBackName: slots.workbenchRailBackName('Spending'),
    workbenchRailLineAmount: slots.workbenchRailLineAmount('Groceries'),
    workbenchRailLineAmountEvery: slots.workbenchRailLineAmountEvery('A new car', 5),
    workbenchRailLineTier: slots.workbenchRailLineTier('Groceries'),
    workbenchRailDepositLabel: slots.workbenchRailDepositLabel('Sam’s 401(k)'),
    workbenchRailEmployerPlan: slots.workbenchRailEmployerPlan('4,000'),
    workbenchRailMixPlan: slots.workbenchRailMixPlan('62'),
    workbenchRailMixSum: slots.workbenchRailMixSum('90'),
    workbenchRailRothStartPast: slots.workbenchRailRothStartPast(2026),
    trayRothLineChoice: slots.trayRothLineChoice(copy.conversionLineBracket22),
    trayRothLineDetailBracket: slots.trayRothLineDetailBracket('211,400', 2026),
    trayRothLineDetailMedicare: [slots.trayRothLineDetailMedicare('218,000', 2028, '136', 2030, 'Alex', false), slots.trayRothLineDetailMedicare('218,000', 2028, '136', 2030, null, true), slots.trayRothLineDetailMedicare('218,000', 2028, '136', 2030, null, false)].join(' '),
    trayRothLineDetailMarketplace: slots.trayRothLineDetailMarketplace('84,600', 2026, '8,400'),
    workbenchRailClaimLabel: slots.workbenchRailClaimLabel('your spouse’s'),
    workbenchRailClaimRange: slots.workbenchRailClaimRange(62),
    workbenchRailRecAction: slots.workbenchRailRecAction('Taxable first', '$40,000 a year for 5 years, starting in 2027'),
    workbenchRailRefusedStopWindow: slots.workbenchRailRefusedStopWindow(2026, 2036),
    // The one-time lever's refusals (the one-time what-if plan's KTD6), each named with "Selling the house".
    workbenchRailRefusedOneTimeClosed: slots.workbenchRailRefusedOneTimeClosed('Selling the house'),
    workbenchRailRefusedOneTimeUnsettledGift: slots.workbenchRailRefusedOneTimeUnsettledGift('Selling the house', 2026, 2026),
    workbenchRailRefusedOneTimeUnsettledSale: slots.workbenchRailRefusedOneTimeUnsettledSale('Selling the house', 2026, 2026),
    workbenchRailRefusedOneTimeSaleEarlier: slots.workbenchRailRefusedOneTimeSaleEarlier('Selling the house', 2030),
    workbenchRailRefusedOneTimeMainHomes: slots.workbenchRailRefusedOneTimeMainHomes('Selling the house', 'Selling the cabin'),
    workbenchRailRefusedOneTimeYearOutsideGift: slots.workbenchRailRefusedOneTimeYearOutsideGift('Selling the house', 2025, 2027, 2088),
    workbenchRailRefusedOneTimeYearOutsideSale: slots.workbenchRailRefusedOneTimeYearOutsideSale('Selling the house', 2081, 2031, 2080, 2030),
    workbenchRailRefusedOneTimeInBalances: slots.workbenchRailRefusedOneTimeInBalances('Selling the house', 2026, 2026),
    workbenchRailRefusedRothLine: [slots.workbenchRailRefusedRothLine(copy.conversionLineMarketplaceLimit, 2032, 2033), slots.workbenchRailRefusedRothLine(copy.conversionLineMedicare1, 2026, 2026)].join(' '),
    workbenchPairPay: slots.workbenchPairPay('Sam'),
    workbenchPairPutIn: slots.workbenchPairPutIn('Roth'),
    workbenchPairTakenFrom: slots.workbenchPairTakenFrom('Taxable'),
    workbenchPairRequiredOf: slots.workbenchPairRequiredOf('Alex’s IRA inherited in 2023'),
    workbenchPairRanOut: slots.workbenchPairRanOut('This what-if', 2049),
    snapshotRingStopIn: [slots.snapshotRingStopIn(2031), slots.snapshotRingStopIn(2031, true)].join(' '),
    answerSpokenProvisional: slots.answerSpokenProvisional('Your date is about 7 years out, around 2033, with your Guardrails (about 9 of 10 futures). Without it, around 2036.'),
    snapshotStatRateYearLabel: [slots.snapshotStatRateYearLabel({ year: 2036 }, null), slots.snapshotStatRateYearLabel({ year: 2033 }, 'Guardrails')].join(' '),
    snapshotStatTaxYearLabel: [slots.snapshotStatTaxYearLabel({ year: 2036 }, null), slots.snapshotStatTaxYearLabel({ year: 2033 }, 'Floor and Ceiling')].join(' '),
    snapshotStatRateRetiredLabel: [slots.snapshotStatRateRetiredLabel(null), slots.snapshotStatRateRetiredLabel(2026)].join(' '),
    snapshotStatTaxThroughLabel: [slots.snapshotStatTaxThroughLabel('working', 2044, null), slots.snapshotStatTaxThroughLabel({ year: 2033 }, 2044, 'Guardrails')].join(' '),
    snapshotRingStoppedIn: [slots.snapshotRingStoppedIn(2025), slots.snapshotRingStoppedIn(2025, true)].join(' '),
    snapshotInvestedAsEnteredIn: slots.snapshotInvestedAsEnteredIn(2025),
    balanceSheetTotal: slots.balanceSheetTotal('$1,240,000'),
    balanceHistoryPoint: slots.balanceHistoryPoint('March 3, 2026', '$1,240,000'),
    balanceHistoryOnly: [slots.balanceHistoryOnly('March 3, 2026', '$1,240,000', true), slots.balanceHistoryOnly('March 3, 2026', '$1,240,000', false)].join(' '),
    balanceHistoryJoined: slots.balanceHistoryJoined('your 401(k)', '$40,000'),
    balanceHistoryLeft: slots.balanceHistoryLeft('your 401(k)', '$40,000'),
    balanceHistoryUndated: [slots.balanceHistoryUndated(['your 401(k)']), slots.balanceHistoryUndated(['your 401(k)', 'Sam’s Roth IRA'])].join(' '),
    balanceHistoryCleared: [slots.balanceHistoryCleared(['your 401(k)']), slots.balanceHistoryCleared(['your 401(k)', 'Sam’s Roth IRA'])].join(' '),
    balanceHistoryDeletedMeta: slots.balanceHistoryDeletedMeta('Pre-tax', 'March 3, 2026', '$40,000'),
    balanceHistoryForget: slots.balanceHistoryForget('your 401(k)'),
    balanceHistoryForgetAsk: slots.balanceHistoryForgetAsk('your 401(k)'),
    planNotesFull: slots.planNotesFull(20_000),
    snapshotApprox: slots.snapshotApprox('$312k'),
    snapshotRate: slots.snapshotRate(4.12),
    snapshotFanAgeAxis: slots.snapshotFanAgeAxis('Alex'),
    snapshotFanTipRange: slots.snapshotFanTipRange('$400k', '$2.1mm'),
    snapshotFanTipInner: slots.snapshotFanTipInner('$800k', '$1.6mm'),
    snapshotFanTipMedian: slots.snapshotFanTipMedian('$1.2mm'),
    snapshotFanPoint: [slots.snapshotFanPoint('Ages 70 and 68', '$400k', '$2.1mm'), slots.snapshotFanPoint('Ages 61 and 59', '$1.95mm', '$1.95mm')].join(' '),
    snapshotFanPointInner: [slots.snapshotFanPointInner('Ages 70 and 68', '$800k', '$1.6mm'), slots.snapshotFanPointInner('Ages 61 and 59', '$1.95mm', '$1.95mm')].join(' '),
    snapshotFanPointMedian: slots.snapshotFanPointMedian('Ages 70 and 68', '$1.2mm'),
    probabilitySurvivorRow: [slots.probabilitySurvivorRow('7 of 10'), slots.probabilitySurvivorRow('9 of 10', 'Floor and Ceiling')].join(' '),
    probabilityEssentialsRow: [slots.probabilityEssentialsRow('better than 9 of 10'), slots.probabilityEssentialsRow('better than 9 of 10', true)].join(' '),
    probabilityDifference: slots.probabilityDifference('7 of 10', '8 of 10', 'new what-if'),
    probabilityDifferenceAsEntered: [slots.probabilityDifferenceAsEntered('your plan', '7 of 10', 'new what-if', '8 of 10'), slots.probabilityDifferenceAsEntered('your plan', '7 of 10', 'new what-if', '8 of 10', 'floor')].join(' '),
    probabilityDifferencePointed: [
      slots.probabilityDifferencePointed(slots.probabilityDifferenceAsEntered('your plan', '7 of 10', 'new what-if', '8 of 10'), slots.probabilityRuleUnreadUnder('Guardrails', copy.probabilityRuleSideAsPlan)),
      slots.probabilityDifferencePointed(slots.workbenchRailEven('7 of 10', 'full'), slots.probabilityRuleUnreadUnder('Floor and Ceiling', 'New what-if')),
    ].join(' '),
    probabilityBarFigure: slots.probabilityBarFigure('$2.1mm'),
    probabilityBarPoint: slots.probabilityBarPoint('Your plan', '~$2.1mm'),
    oddsYearTick: slots.oddsYearTick(2031),
    oddsCeilingLines: slots.oddsCeilingLines().join(' '),
    snapshotRingLastStop: slots.snapshotRingLastStop('Sam', 2033),
    stillHeldAtRunOut: [slots.stillHeldAtRunOut('600,000'), slots.stillHeldAtRunOut('600,000', 'Your plan')].join(' '),
    cashFlowsBetweenStops: [slots.cashFlowsBetweenStops(2031, 2032, ['28,000', '30,000'], ['8,000', '8,000'], true), slots.cashFlowsBetweenStops(2031, 2031, ['90,000', '90,000'], ['0', '0'], false)].join(' '),
    staleLaterStopSpending: slots.staleLaterStopSpending('Sam', 4, '20,000'),
    cashFlowsSideNote: slots.cashFlowsSideNote(copy.workbenchRailPlanLabel, copy.workbenchPayCheckStatePayInWFirst),
    staleLaterStop: `${slots.staleLaterStop('Sam', 4, '20,000')} ${slots.staleLaterStop('Alex', 1, null)}`,
    staleAgedBalances: slots.staleAgedBalances(2025),
    // The balances drawer, the gate in a later year and the old balances by name ("Fresh balances", 2026-12-23).
    staleAgedBalancesNamed: slots.staleAgedBalancesNamed([{ name: 'Alex’s 401(k)', year: 2025 }, { name: 'Brokerage', year: 2024 }]),
    balancesRowWas: slots.balancesRowWas('412,000', 'December 20, 2026'),
    balancesMoveTitle: slots.balancesMoveTitle(2027),
    balancesMoveSave: slots.balancesMoveSave(2027),
    balancesMoveIntro: slots.balancesMoveIntro(2026, 2027),
    balancesBoxWas: slots.balancesBoxWas('300,000'),
    balancesMoveCheck: [slots.balancesMoveCheck(2027, ['pay', 'spending', 'deposits', 'long-term care cost', 'home sale figures', 'home’s worth', 'purchases', 'past losses']), slots.balancesMoveCheck(2027, ['spending']), slots.balancesMoveCheck(2027, [])].join(' '),
    balancesMoveCheckMix: slots.balancesMoveCheckMix(2027),
    balancesNotePurchase: [slots.balancesNotePurchase('New car', 2026, null), slots.balancesNotePurchase('Big trip', 2026, 2031)].join(' '),
    balancesMovePurchase: [slots.balancesMovePurchase('New car', [2026], false, false), slots.balancesMovePurchase('Big trip', [2026, 2028], true, true), slots.balancesMovePurchase('New car', [2026], false, false, true)].join(' '),
    balancesMovePassed: [slots.balancesMovePassed(['New roof', 'Travel'], 2027), slots.balancesMovePassed(['New roof'], 2027)].join(' '),
    accountBalanceNeedsMove: slots.accountBalanceNeedsMove(2026),
    balancesMoveCheckPrices: [slots.balancesMoveCheckPrices(2026, 2027), slots.balancesMoveCheckPrices(2026, 2027, true), slots.balancesMoveCheckPrices(2026, 2027, false, true)].join(' '),
    balancesMoveTrips: [slots.balancesMoveTrips('Alex’s 401(k)', 'That is over this year’s limit.'), slots.balancesMoveTrips('Alex’s 401(k)', 'That is over this year’s limit.', true)].join(' '),
    balancesMoveLoan: [slots.balancesMoveLoan('Mortgage', 2026), slots.balancesMoveLoan('Mortgage', 2026, true)].join(' '),
    planMovedYear: [slots.planMovedYear(2027, ['balances', 'pay', 'spending', 'deposits']), slots.planMovedYear(2027, ['balances', 'spending']), slots.planMovedYear(2027, ['pay']), slots.planMovedYear(2027, [])].join(' '),
    reentryUpdateNewYear: slots.reentryUpdateNewYear(2027),
    reentryAffirmNewYear: slots.reentryAffirmNewYear(2026),
    staleAgedBalancesCount: slots.staleAgedBalancesCount(5),
    reentryNewYear: slots.reentryNewYear(2027, 2026),
    netWorthBalanceEntered: slots.netWorthBalanceEntered('December 20, 2026'),
    probabilityDateOdds: slots.probabilityDateOdds('about 9 of 10 futures'),
    oddsInline: slots.oddsInline(['Your date', '9 of 10']),
    trayDollars: slots.trayDollars('12,000'),
    trayLineEvery: slots.trayLineEvery('40,000', 5),
    trayAge: slots.trayAge(67),
    trayMixPlan: slots.trayMixPlan('60'),
    trayMixPlanPath: slots.trayMixPlanPath('60', '40', 2040),
    trayMixHoldsOne: slots.trayMixHoldsOne(2040),
    trayStockLabel: slots.trayStockLabel('ZZZQX'),
    trayStockLost: slots.trayStockLost('$40,000'),
    trayStockNeedsBasis: slots.trayStockNeedsBasis('ZZZQX'),
    trayStockEmpties: slots.trayStockEmpties('ZZZQX'),
    trayStockRuleSees: slots.trayStockRuleSees('Floor and Ceiling'),
    workbenchRailRefusedStockGone: slots.workbenchRailRefusedStockGone('ZZZQX'),
    workbenchRailRefusedStockBasis: slots.workbenchRailRefusedStockBasis('ZZZQX'),
    workbenchRailRefusedStockEmpties: slots.workbenchRailRefusedStockEmpties('ZZZQX'),
    workbenchRailApplyWithheldFall: [slots.workbenchRailApplyWithheldFall(false, false, 1), slots.workbenchRailApplyWithheldFall(true, true, 2)].join(' '),
    trayPaceEven: slots.trayPaceEven(2033),
    trayPaceEvenTo: slots.trayPaceEvenTo(2029),
    trayPaceYearOf: slots.trayPaceYearOf('Alex’s IRA inherited in 2023'),
    trayPaceNeedsYear: slots.trayPaceNeedsYear(2026, 2033),
    trayPaceYearPast: slots.trayPaceYearPast(2027),
    trayPaceYearRange: slots.trayPaceYearRange(2026, 2033),
    trayOneTimePlanned: slots.trayOneTimePlanned(2030),
    trayOneTimeYearOf: slots.trayOneTimeYearOf('Selling the house'),
    trayOneTimePickYear: slots.trayOneTimePickYear(2027, 2088),
    trayOneTimeSaleYearRange: slots.trayOneTimeSaleYearRange(2031, 2080, 2030),
    trayOneTimeGiftYearInBalances: slots.trayOneTimeGiftYearInBalances(2027, 2088, 2026, 2026),
    trayOneTimeFlaggedGiftNote: slots.trayOneTimeFlaggedGiftNote('Selling the house', 2026, 2026),
    trayOneTimeUnsettledSaleNote: slots.trayOneTimeUnsettledSaleNote('Selling the house', 2026, 2026),
    trayOneTimeMainHomesNote: slots.trayOneTimeMainHomesNote('Selling the house', 'Selling the cabin'),
    trayOneTimeSaleMoved: slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000'),
    trayOneTimeSaleLeftOut: slots.trayOneTimeSaleLeftOut('$450,000'),
    trayOneTimeSaleCostsOut: ([[true, true], [true, false], [false, true]] as const).map(([b, a]) => slots.trayOneTimeSaleCostsOut(b, a)).join(' '),
    trayOneTimeSaleStillPays: [slots.trayOneTimeSaleStillPays(2030, ['Next home'], []), slots.trayOneTimeSaleStillPays(2030, [], ['Next home loan']), slots.trayOneTimeSaleStillPays(2030, ['Next home', 'Movers'], ['Next home loan'])].join(' '),
    trayOneTimeSaleHousing: (['lines', 'purchases', 'both'] as const).map((timed) => slots.trayOneTimeSaleHousing(2030, timed)).join(' '),
    trayOneTimeGiftLeftOut: slots.trayOneTimeGiftLeftOut('$250,000'),
    trayOneTimeGiftMoved: slots.trayOneTimeGiftMoved('$250,000', 2034, '$205,000'),
    trayOneTimeApplyMoves: slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2034 }]),
    trayOneTimeApplyDeletes: [slots.trayOneTimeApplyDeletes(['Selling the house']), slots.trayOneTimeApplyDeletes(['Selling the house'], true), slots.trayOneTimeApplyDeletes(['Selling the house'], true, true)].join(' '),
    probabilityDifferenceBetween: slots.probabilityDifferenceBetween('Move to Florida', '7 of 10', 'new what-if', '8 of 10'),
    probabilityDifferencePer100: (['full', 'floor'] as const)
      .flatMap((on) => ([[96, 93], [100, 0], [0, 100], [96, 96], [100, 100], [0, 0]] as const).map(([a, b]) => slots.probabilityDifferencePer100(on, 'your plan', a, 'new what-if', b)))
      .join(' '),
    subsidyRegimeCostDelta: slots.subsidyRegimeCostDelta('320,000', '330,000'),
    subsidyRegimeCostDeltaCurrentLaw: slots.subsidyRegimeCostDeltaCurrentLaw('380,000', '345,000'),
    subsidyRegimeCostDeltaBigger: slots.subsidyRegimeCostDeltaBigger('345,000', '380,000'),
    subsidyRegimeCostEven: slots.subsidyRegimeCostEven('270,000'),
    subsidyRegimeCostDeltaWith: slots.subsidyRegimeCostDeltaWith('Old rules', '320,000', '330,000'),
    probabilityKeptChanged: slots.probabilityKeptChanged('Move to Florida'),
    probabilityRuleRowUnread: slots.probabilityRuleRowUnread('Guardrails'),
    probabilityRuleWhen: slots.probabilityRuleWhen('Alex', 90),
    probabilityRuleWhose: slots.probabilityRuleWhose('Alex'),
    probabilityRuleDrift: slots.probabilityRuleDrift('Guardrails', '85%', 'your plan', 'when Alex is 90'),
    probabilityRuleDeepest: [
      slots.probabilityRuleDeepest('Floor and Ceiling', '73%', 'this what-if', '43,500', '59,600'),
      slots.probabilityRuleDeepest('Guardrails', '67%', 'this what-if', '39,200', '58,500', 'alone'),
      slots.probabilityRuleDeepest('Guardrails', '73%', 'your plan', '43,500', '59,600', 'couple', true),
      slots.probabilityRuleDeepest('Guardrails', '60%', 'your plan', '35,300', '58,500', 'alone', false, true),
    ].join(' '),
    probabilityRuleNeverBelow: [slots.probabilityRuleNeverBelow('Guardrails', 'your plan'), slots.probabilityRuleNeverBelow('Floor and Ceiling', 'this what-if', true)].join(' '),
    probabilityRuleYearsOnLimit: [
      slots.probabilityRuleYearsOnLimit(12, 'lower', 'your Essential lines'),
      slots.probabilityRuleYearsOnLimit(9, 'essentials', 'your Essential lines'),
      slots.probabilityRuleYearsOnLimit(7, 'lowest', 'the part of your spending that can’t be cut'),
      slots.probabilityRuleYearsOnLimit(1, 'essentials', 'the part of your spending that can’t be cut'),
    ].join(' '),
    probabilityRuleSkipToEssentials: [slots.probabilityRuleSkipToEssentials('your Essential lines'), slots.probabilityRuleSkipToEssentials('the part of your spending that can’t be cut')].join(' '),
    probabilityRuleOwnSettings: slots.probabilityRuleOwnSettings('Guardrails'),
    probabilityRuleUnreadUnder: [slots.probabilityRuleUnreadUnder('Floor and Ceiling', 'New what-if'), slots.probabilityRuleUnreadUnder('Guardrails', copy.probabilityRuleSideAsPlan)].join(' '),
    probabilityRuleDeepestTie: [
      slots.probabilityRuleDeepestTie('Guardrails', 'about 17 of 100 futures', true, '73%', 'your plan', '56,900', '78,000', 'couple'),
      slots.probabilityRuleDeepestTie(null, 'about 17 of 100 futures', true, '73%', 'this what-if', '42,000', '57,500', 'alone', true),
      slots.probabilityRuleDeepestTie('Guardrails', 'about 17 of 100 futures', true, '73%', 'your plan', '56,900', '78,000', null),
      slots.probabilityRuleDeepestTie('Guardrails', 'about 12 of 100 futures', true, '60%', 'your plan', '35,300', '58,500', 'alone', false, true),
    ].join(' '),
    probabilityRulePinned: (() => {
      const level = (l: string, p: string) => ({ limitLow: l, limitHigh: l, planLow: p, planHigh: p })
      return [
        slots.probabilityRulePinned('Floor and Ceiling', 'about 56 of 100 futures', true, { lead: { kind: 'lower', share: '85%', self: 'your plan', thatYear: false }, couple: level('66,300', '78,000'), alone: level('49,725', '58,500'), twoPeople: true }, false),
        // Led by its count of futures with any year cut (U10's second read, B-H5).
        slots.probabilityRulePinned('Floor and Ceiling', 'about 56 of 100 futures', true, { lead: { kind: 'lower', share: '85%', self: 'your plan', thatYear: false }, couple: level('66,300', '78,000'), alone: level('49,725', '58,500'), twoPeople: true }, false, { futures: 'about 85 of 100 futures', plural: true }),
        slots.probabilityRulePinned(null, '1 of 100 futures', false, { lead: { kind: 'lower', share: '85%', self: 'your plan', thatYear: false }, couple: level('66,300', '78,000'), alone: null, twoPeople: false }, false, { futures: 'about 3 of 100 futures', plural: true }),
        slots.probabilityRulePinned('Guardrails', 'about 26 of 100 futures', true, { lead: { kind: 'essentials', cut: false, essentials: 'your Essential lines' }, couple: level('46,000', '66,000'), alone: level('42,000', '57,000'), twoPeople: true }, true),
        slots.probabilityRulePinned('Floor and Ceiling', 'about 50 of 100 futures', true, { lead: { kind: 'lower', share: '85%', self: 'your plan', thatYear: false }, couple: level('66,300', '78,000'), alone: null, twoPeople: false }, false),
        slots.probabilityRulePinned('Guardrails', 'about 75 of 100 futures', true, { lead: { kind: 'essentials', cut: false, essentials: 'your Essential lines' }, couple: { ...level('41,600', '46,600'), planHigh: '71,600' }, alone: level('38,000', '41,750'), twoPeople: true }, true),
        slots.probabilityRulePinned('Floor and Ceiling', 'about 54 of 100 futures', true, { lead: { kind: 'lower', share: '85%', self: 'your plan', thatYear: true }, couple: { limitLow: '35,360', limitHigh: '50,660', planLow: '41,600', planHigh: '59,600' }, alone: { limitLow: '28,475', limitHigh: '43,775', planLow: '33,500', planHigh: '51,500' }, twoPeople: true }, true),
        slots.probabilityRulePinned('Floor and Ceiling', 'about 56 of 100 futures', true, { lead: { kind: 'either', share: '85%', self: 'this what-if', essentials: 'the part of your spending that can’t be cut', thatYear: true }, couple: { limitLow: '41,600', limitHigh: '64,260', planLow: '45,600', planHigh: '75,600' }, alone: null, twoPeople: false }, true),
        slots.probabilityRulePinned(null, 'about 12 of 100 futures', true, { lead: { kind: 'essentials', cut: false, essentials: 'your Essential lines' }, couple: level('41,600', '59,600'), alone: level('41,600', '59,600'), twoPeople: true }, false),
        slots.probabilityRulePinned('Floor and Ceiling', 'fewer than 1 of 100 futures', false, { lead: { kind: 'either', share: null, self: 'your plan', essentials: 'your Essential lines', thatYear: false }, couple: null, alone: null, twoPeople: true }, false),
      ].join(' ')
    })(),
    probabilityRuleLimitMovesEnds: [slots.probabilityRuleLimitMovesEnds(['Mortgage & taxes'], [2034]), slots.probabilityRuleLimitMovesEnds(['Travel', 'Mortgage & taxes'], [2034, 2030])].join(' '),
    probabilityRuleLimitMovesEndsSwitch: [slots.probabilityRuleLimitMovesEndsSwitch(['See the kids'], [2034]), slots.probabilityRuleLimitMovesEndsSwitch(['Travel', 'See the kids'], [2034, 2030])].join(' '),
    probabilityRuleLimitMoves: [slots.probabilityRuleLimitMoves('essentials', 'your Essential lines', true),slots.probabilityRuleLimitMoves('essentials', 'the part of your spending that can’t be cut', false), slots.probabilityRuleLimitMoves('lower', 'your Essential lines', true), slots.probabilityRuleLimitMoves('both', 'your Essential lines', true), slots.probabilityRuleLimitMoves('switch', 'your Essential lines', true)].join(' '),
    probabilityRulePairCuts: [
      slots.probabilityRulePairCuts('Guardrails', 'about 25 of 100 futures', true, 'guardrails'),
      slots.probabilityRulePairCuts('Guardrails', 'about 36 of 100 futures', true, 'guardrails', true),
      slots.probabilityRulePairCuts('Floor and Ceiling', 'about 56 of 100 futures', true, 'floor-and-ceiling'),
      // Led by its count of futures with any year cut (U10's second read, B-H5).
      slots.probabilityRulePairCuts('Floor and Ceiling', 'about 56 of 100 futures', true, 'floor-and-ceiling', false, { futures: 'about 85 of 100 futures', plural: true }),
    ].join(' '),
    probabilityRulePairWorst: [
      slots.probabilityRulePairWorst('67%', 'this what-if', '39,200', '58,500', 'alone'),
      slots.probabilityRulePairWorst('73%', 'this what-if', '43,500', '59,600', 'couple', true),
      slots.probabilityRulePairWorst('73%', 'this what-if', '43,500', '59,600', null),
      slots.probabilityRulePairWorst('65%', 'this what-if', '38,000', '58,500', 'alone', false, true),
    ].join(' '),
    probabilityRuleDriftPair: [
      slots.probabilityRuleDriftPair('when Alex is 90', 'Guardrails', '90%', 'Floor and Ceiling', '100%'),
      // The year after a run-out's U6 (R7): each side's count of the futures whose money had run out by then, either or both.
      slots.probabilityRuleDriftPair('when Alex is 90', 'Guardrails', '89%', 'Floor and Ceiling', '100%', 'fewer than 1 of 100', 'about 3 of 100', true),
      slots.probabilityRuleDriftPair('when you are 85', 'Floor and Ceiling', '100%', 'Guardrails', '85%', null, 'about 4 of 100', false),
    ].join(' '),
    probabilityRuleRunOutsPair: [slots.probabilityRuleRunOutsPair('new what-if', 'about 10 of 100', 'your plan', 'about 9 of 100'), slots.probabilityRuleRunOutsPair('Retire at 62', 'fewer than 1 of 100', 'your plan', 'all')].join(' '),
    probabilityRuleStops: [
      slots.probabilityRuleStops('Guardrails', 80, 80, 'Alex', 'Sam', true),
      slots.probabilityRuleStops('Guardrails', 80, 85, 'Alex', null, false),
      slots.probabilityRuleStops('Guardrails', 80, 80, '', '', true),
      slots.probabilityRuleStops('Guardrails', 80, 80, 'Alex', 'Sam', false, true),
      slots.probabilityRuleStops('Guardrails', 80, 85, 'Alex', null, true, true),
    ].join(' '),
    probabilityRuleFactRunOutsSplit: [
      slots.probabilityRuleFactRunOutsSplit('about 14 of 100 futures', true, 'fewer than 1 of 100', 'about 14 of 100', 'Guardrails'),
      slots.probabilityRuleFactRunOutsSplit('every future', false, 'all of them', 'fewer than 1 of 100', 'Guardrails'),
      slots.probabilityRuleFactRunOutsSplit('about 14 of 100 futures', true, 'fewer than 1 of 100', 'about 14 of 100', 'Guardrails', { share: 'about 86 of 100', heading: 'about 9 of 10 futures' }),
    ].join(' '),
    probabilityRuleRunOutsPart: [
      slots.probabilityRuleRunOutsPart('fewer', undefined),
      slots.probabilityRuleRunOutsPart('about', 14),
      slots.probabilityRuleRunOutsPart('more', undefined),
      slots.probabilityRuleRunOutsPart('every', undefined),
    ].join(', '),
    probabilityRuleMedicalApart: slots.probabilityRuleMedicalApart('Guardrails', '6,000'),
    probabilityRuleLowerNoCause: slots.probabilityRuleLowerNoCause('Guardrails', 'this what-if'),
    probabilityRuleLowerRaises: slots.probabilityRuleLowerRaises('Floor and Ceiling', 'your plan'),
    probabilityRulePercent: slots.probabilityRulePercent(85),
    probabilityRuleSettingPercent: [slots.probabilityRuleSettingPercent('87.5'), slots.probabilityRuleSettingPercent('75')].join(' '),
    probabilityRuleUnreadFailed: slots.probabilityRuleUnreadFailed('Guardrails'),
    probabilityRuleUnreadHold: slots.probabilityRuleUnreadHold('Guardrails'),
    probabilityRuleUnreadNoSavings: slots.probabilityRuleUnreadNoSavings('Floor and Ceiling'),
    probabilityRuleUnreadRing: slots.probabilityRuleUnreadRing('this what-if'),
    // The headline on the spending style (S1 to S27): one sample per branch that prints its own words.
    styledLead: [
      slots.styledLead('On track', 'Guardrails', '9 of 10', { kind: 'differs', without: '7 of 10' }),
      slots.styledLead(copy.styledTopWord, 'Floor and Ceiling', slots.xOfTenAtCeiling(), { kind: 'same' }),
      slots.styledLead('On track', 'Guardrails', '9 of 10', { kind: 'same-run-outs', n: 10, more: false }),
      slots.styledLead('Borderline', 'Guardrails', '7 of 10', { kind: 'same-run-outs', n: 3, more: true }),
      slots.styledLead('On track', 'Guardrails', '9 of 10', { kind: 'ceiling', n: 14 }),
      slots.styledLead('On track', 'Floor and Ceiling', '9 of 10', { kind: 'ceiling', n: null }),
    ].join(' '),
    styledBasis: [slots.styledBasis('Guardrails', '9 of 10', { kind: 'differs', without: '7 of 10' }), slots.styledBasis('Floor and Ceiling', '9 of 10', { kind: 'same' })].join(' '),
    styledLeadUnread: slots.styledLeadUnread('Borderline', '7 of 10', 'Guardrails'),
    styledPrice: (['full', 'line', 'row'] as const)
      .flatMap((seat) => STYLED_PRICE_FORMS.flatMap((form) => (['plan', 'what-if'] as const).map((base) => slots.styledPrice(form, seat, base))))
      .join(' '),
    styledCost: STYLED_PRICE_FORMS.flatMap((form) => (['plan', 'test'] as const).map((base) => slots.styledCost(form, base))).join(' '),
    stressTableNoCost: (['plan', 'test'] as const).map((base) => slots.stressTableNoCost(base)).join(' '),
    styledEarlierPrice: [slots.styledEarlierPrice(2029, STYLED_PRICE_FORMS[0]!, 'full'), slots.styledEarlierPrice(2026, STYLED_PRICE_FORMS[4]!, 'line')].join(' '),
    styledInYear: slots.styledInYear(2055),
    styledSpendingUnderRing: (['right', 'left'] as const).map((half) => slots.styledSpendingUnderRing('Floor and Ceiling', half)).join(' '),
    styledRow: slots.styledRow('Guardrails', '7 of 10'),
    styledRowPending: slots.styledRowPending('Floor and Ceiling'),
    styledCell: (
      [
        ['Guardrails', 'Guardrails'],
        ['Guardrails', 'Floor and Ceiling'],
        ['Guardrails', null],
        [null, 'Guardrails'],
      ] as const
    )
      .flatMap(([a, b]) =>
        ([['9 of 10', '7 of 10'], [slots.xOfTenAtCeiling(), slots.xOfTenAtCeiling()]] as const).flatMap(([x, y]) =>
          [true, false].flatMap((same) =>
            [null, { year: 2034, n: 4, more: false }, { year: 2032, n: 1, more: true }].map((stop) =>
              slots.styledCell({ title: 'Your plan', mid: 'your plan', count: x, rule: a }, { title: 'New what-if', mid: 'new what-if', count: y, rule: b }, same, stop),
            ),
          ),
        ),
      )
      .join(' '),
    styledRival: (
      [
        [{ date: { kind: 'dated', year: 2033, past: false }, style: { kind: 'read', rule: 'Guardrails', settings: false } }, [{ kind: 'style', rule: 'Floor and Ceiling' }]],
        [{ date: { kind: 'dated', year: 2025, past: true }, style: { kind: 'read', rule: 'Guardrails', settings: true } }, [{ kind: 'settings', of: null }]],
        [{ date: { kind: 'none', lastYear: 2036, bothUseIt: true }, style: { kind: 'read', rule: 'Guardrails', settings: true } }, [{ kind: 'settings', of: 'Retire at 62' }, { kind: 'style', rule: 'Floor and Ceiling' }]],
        [{ date: { kind: 'none', lastYear: 2036, bothUseIt: false }, style: { kind: 'read', rule: 'Guardrails', settings: false } }, [{ kind: 'style', rule: 'Floor and Ceiling' }]],
        [{ date: { kind: 'none', lastYear: 2036, bothUseIt: false }, style: { kind: 'none' } }, [{ kind: 'style', rule: 'Guardrails' }]],
        [{ date: { kind: 'dated', year: 2035, past: false }, style: { kind: 'unread', rule: 'Guardrails' } }, [{ kind: 'style', rule: 'Floor and Ceiling' }]],
        [{ date: { kind: 'none', lastYear: 2036, bothUseIt: false }, style: { kind: 'unread', rule: 'Guardrails' } }, [{ kind: 'style', rule: 'Floor and Ceiling' }]],
      ] as const satisfies readonly (readonly [StyledRivalPlan, readonly StyledRival[]])[]
    )
      .map(([plan, rivals]) => slots.styledRival(plan, rivals))
      .join(' '),
    styledEssentialsRow: slots.styledEssentialsRow('Guardrails'),
    styledEssentialsCell: [slots.styledEssentialsCell('Guardrails'), slots.styledEssentialsCell(null)].join(' '),
    styledNearest: [slots.styledNearest('Guardrails', 8), slots.styledNearest('Floor and Ceiling', 10)].join(' '),
    styledOddsEdge: slots.styledOddsEdge('Guardrails', 2036),
    styledOddsDip: [slots.styledOddsDip('Guardrails', 2031), slots.styledOddsDip('Floor and Ceiling', null)].join(' '),
    styledCellPickLower: slots.styledCellPickLower('Guardrails', '9 of 10', slots.xOfTenAtCeiling()),
    styledRunOutsWhole: (
      [
        [{ kind: 'about', n: 9 }, { kind: 'about', n: 30 }],
        [{ kind: 'about', n: 14 }, { kind: 'fewer' }],
        [{ kind: 'every' }, { kind: 'more' }],
        [{ kind: 'every' }, { kind: 'every' }],
        [{ kind: 'fewer' }, { kind: 'fewer' }],
      ] as const
    )
      .map(([withIt, without]) => slots.styledRunOutsWhole('Guardrails', withIt, without))
      .join(' '),
    styledDateLead: [
      slots.styledDateLead({ kind: 'ahead', claim: slots.dateInYearsAnchored(7, 2033) }, 'Guardrails', null, { kind: 'other', date: 'around 2035' }),
      slots.styledDateLead({ kind: 'ahead', claim: copy.dateFreeToday }, 'Guardrails', slots.withOddsAtCeiling(), { kind: 'same' }),
      slots.styledDateLead({ kind: 'ahead', claim: slots.dateInYearsAnchored(1, 2027) }, 'Floor and Ceiling', slots.withOdds('9 of 10'), { kind: 'none', lastYear: 2036 }),
      slots.styledDateLead({ kind: 'now', year: 2033 }, 'Guardrails', null, { kind: 'other', date: 'today' }),
      slots.styledDateLead({ kind: 'past', year: 2025 }, 'Guardrails', null, { kind: 'same' }),
    ].join(' '),
    styledNoDateLead: [slots.styledNoDateLead(2036, 'Guardrails', 'around 2036'), slots.styledNoDateLead(2036, 'Floor and Ceiling', null)].join(' '),
    styledDateUnread: slots.styledDateUnread('Guardrails'),
    plainLead: [slots.plainLead(copy.outcomeOnTrack, '9 of 10'), slots.plainLead(copy.outcomeOverFunded, slots.xOfTenAtCeiling()), slots.plainLead(copy.outcomeAlreadyFailing, '0 of 10')].join(' '),
    styledStopWithout: slots.styledStopWithout(2033, 'Guardrails', slots.withOdds('8 of 10')),
    styledRunOutsWithout: [slots.styledRunOutsWithout('Guardrails', 7, true), slots.styledRunOutsWithout('Floor and Ceiling', 1, false)].join(' '),
    styledEarlier: slots.styledEarlier('2029 to 2034', '2035 or 2036', 'Guardrails'),
    styledEarlierWithout: [slots.styledEarlierWithout('Guardrails', '4 of 10', null), slots.styledEarlierWithout('Guardrails', slots.xOfTenAtCeiling(), 2026)].join(' '),
    styledEarlierCause: [slots.styledEarlierCause('Floor and Ceiling', 'saving'), slots.styledEarlierCause('Guardrails', 'stop')].join(' '),
    styledYearList: [slots.styledYearList([2031, 2032, 2034], 'and'), slots.styledYearList([2029, 2030, 2031, 2032, 2034], 'or')].join(' '),
    probabilityRuleSpendingWhere: (['elsewhere', 'noHalf', 'noHalfHere'] as const).map((at) => slots.probabilityRuleSpendingWhere('Floor and Ceiling', at)).join(' '),
    probabilityRuleWhereNoHalf: [slots.probabilityRuleWhereNoHalf('Guardrails', true), slots.probabilityRuleWhereNoHalf('Floor and Ceiling', false)].join(' '),
    probabilityRuleFactsHeading: slots.probabilityRuleFactsHeading('Your plan', 'Guardrails', '9 of 10'),
    probabilityRuleFactsHeadingUnread: slots.probabilityRuleFactsHeadingUnread('New what-if', 'Floor and Ceiling'),
    probabilityRuleNeverAsks: slots.probabilityRuleNeverAsks('Guardrails', 'your Essential lines'),
    probabilityRuleLowerAbove: [slots.probabilityRuleLowerAbove('85%', 'your plan', '66,300', '49,725', true), slots.probabilityRuleLowerAbove('85%', 'this what-if', '66,300', null, false)].join(' '),
    probabilityRuleCeiling: [slots.probabilityRuleCeiling('120', 'your plan', '85', true, true, '15', '20'), slots.probabilityRuleCeiling('130', 'this what-if', '90', false, false, '10', '30'), slots.probabilityRuleCeiling('120', 'your plan', '100', false, true, '0', '20')].join(' '),
    probabilityRuleNeverAsksRange: [
      slots.probabilityRuleNeverAsksRange('Floor and Ceiling', 'your Essential lines', '23,600', '41,600', true, { low: '20,000', high: '38,000' }, '6,000'),
      slots.probabilityRuleNeverAsksRange('Guardrails', 'your Essential lines', '23,600', '41,600', true, { low: '38,000', high: '38,000' }, null),
      slots.probabilityRuleNeverAsksRange('Floor and Ceiling', 'your Essential lines', '23,600', '41,600', true, null, '6,000'),
      slots.probabilityRuleNeverAsksRange('Guardrails', 'your Essential lines', '23,600', '41,600', false, null, null),
    ].join(' '),
    probabilityRulePromiseAfter: [slots.probabilityRulePromiseAfter('alone', '11,400'), slots.probabilityRulePromiseAfter('couple', '21,100'), slots.probabilityRulePromiseAfter(null, null)].join(' '),
    probabilityRuleNeverAsksFigure: [
      slots.probabilityRuleNeverAsksFigure('Guardrails', 'the part of your spending that can’t be cut', '48,000', true, null),
      slots.probabilityRuleNeverAsksFigure('Floor and Ceiling', 'your Essential lines', '41,600', false, '6,000'),
      slots.probabilityRuleNeverAsksFigure('Guardrails', 'the part of your spending that can’t be cut, not counting your medical costs', '40,800', true, '6,000'),
      slots.probabilityRuleNeverAsksFigure('Guardrails', 'the part of your spending that can’t be cut', '46,800', true, null, '35,100'),
      slots.probabilityRuleNeverAsksFigure('Guardrails', 'your Essential lines', '46,000', true, '6,000', '42,000'),
      slots.probabilityRuleNeverAsksFigure('Floor and Ceiling', 'the part of your spending that can’t be cut', '46,800', true, null, '35,100', slots.probabilityRuleLowerAbove('85%', 'your plan', '66,300', '49,725', true)),
    ].join(' '),
    probabilityRuleFactDrift: [
      slots.probabilityRuleFactDrift('when Alex is 90', '85%', 'your plan', 'about 58 of 100 futures', true),
      slots.probabilityRuleFactDrift('when Alex is 90', '86%', 'your plan', 'about 59 of 100 futures', true, 'about 7 of 100 futures'),
      slots.probabilityRuleFactDrift('when Alex is 90', '86%', 'your plan', 'about 53 of 100 futures', true, 'about 7 of 100 futures', true),
      slots.probabilityRuleFactDrift('when you are 90', '85%', 'this what-if', 'about 58 of 100 futures', false, 'fewer than 1 of 100 futures'),
    ].join(' '),
    probabilityRuleFactDriftRanOut: [
      slots.probabilityRuleFactDriftRanOut('when Alex is 90', 'about 59 of 100 futures', true, 'about 49 of 100 futures', 'your plan', true, true),
      slots.probabilityRuleFactDriftRanOut('when Alex is 90', 'about 53 of 100 futures', true, 'about 49 of 100 futures', 'your plan', true, true, true),
      slots.probabilityRuleFactDriftRanOut('when you are 85', 'every future', false, 'every future', 'this what-if', false, false),
    ].join(' '),
    probabilityRuleAfterRunOutHalf: [
      slots.probabilityRuleAfterRunOutHalf(null, 'the part of your spending that can’t be cut'),
      slots.probabilityRuleAfterRunOutHalf(null, null),
      slots.probabilityRuleAfterRunOutHalf('couple', 'the part of your spending that can’t be cut'),
      slots.probabilityRuleAfterRunOutHalf('alone', null),
    ].join(' '),
    probabilityRuleAfterPaid: [slots.probabilityRuleAfterPaid('21,100'), slots.probabilityRuleAfterPaid(null)].join(' '),
    probabilityRuleAfterEssentials: [slots.probabilityRuleAfterEssentials('38,000', '38,000'), slots.probabilityRuleAfterEssentials('23,600', '41,600')].join(' '),
    probabilityRuleAfterPlan: [slots.probabilityRuleAfterPlan('your plan'), slots.probabilityRuleAfterPlan('this what-if')].join(' '),
    probabilityRuleAfterDollars: slots.probabilityRuleAfterDollars('59,600'),
    probabilityRuleYearsShare: (['fewer', 'about', 'more', 'every'] as const).map((kind) => slots.probabilityRuleYearsShare({ kind, n: kind === 'about' ? 71 : undefined })).join(' '),
    probabilityRuleAfterEnteredOut: [slots.probabilityRuleAfterEnteredOut('Guardrails', null), slots.probabilityRuleAfterEnteredOut('Floor and Ceiling', 2033)].join(' '),
    probabilityRuleFactDriftNone: [slots.probabilityRuleFactDriftNone(null), slots.probabilityRuleFactDriftNone('Alex’s')].join(' '),
    probabilityRuleFactAbove: [
      slots.probabilityRuleFactAbove('Guardrails', true, 'your plan', 'about 54 of 100 futures', true, 16),
      slots.probabilityRuleFactAbove('Floor and Ceiling', false, 'this what-if', 'every future', false, 1),
    ].join(' '),
    probabilityRuleFactCuts: [slots.probabilityRuleFactCuts('about 25 of 100 futures', true, true, true, true), slots.probabilityRuleFactCuts('about 25 of 100 futures', true, true, true, false), slots.probabilityRuleFactCuts('about 25 of 100 futures', true, true, false, true)].join(' '),
    probabilityRuleFactLimitAny: [
      slots.probabilityRuleFactLimitAny('fewer than 1 of 100 futures', true, 'the part of your spending that can’t be cut', undefined),
      slots.probabilityRuleFactLimitAny('about 4 of 100 futures', true, 'your Essential lines', 'essentials'),
      slots.probabilityRuleFactLimitAny('about 8 of 100 futures', true, 'your Essential lines', 'lower'),
      slots.probabilityRuleFactLimitAny('about 8 of 100 futures', true, 'your Essential lines', 'lower', { futures: 'about 85 of 100 futures', plural: true }),
      slots.probabilityRuleFactLimitAny('about 65 of 100 futures', true, 'your Essential lines', 'both'),
    ].join(' '),
    probabilityRuleFactRunOuts: [slots.probabilityRuleFactRunOuts('about 9 of 100 futures', true, 'Guardrails'), slots.probabilityRuleFactRunOuts('about 2 of 100 futures', true, 'Floor and Ceiling', { share: 'about 98 of 100', heading: 'better than 9 of 10' })].join(' '),
    probabilityRuleChanges: [slots.probabilityRuleChanges('Guardrails', null), slots.probabilityRuleChanges('Floor and Ceiling', 2033)].join(' '),
    probabilityRuleLost: [slots.probabilityRuleLost('Guardrails'), slots.probabilityRuleLost('Floor and Ceiling')].join(' '),
    probabilityRuleLostCause: [slots.probabilityRuleLostCause('your plan'), slots.probabilityRuleLostCause('this what-if')].join(' '),
    probabilityRuleSaved: [slots.probabilityRuleSaved('Guardrails'), slots.probabilityRuleSaved('Floor and Ceiling')].join(' '),
    probabilityRuleSavedCause: [slots.probabilityRuleSavedCause('your plan', 'cut'), slots.probabilityRuleSavedCause('this what-if', 'cut-or-skip')].join(' '),
    probabilityRuleSteady: [slots.probabilityRuleSteady('Guardrails'), slots.probabilityRuleSteady('Floor and Ceiling')].join(' '),
    probabilityRuleStartDue: [slots.probabilityRuleStartDue('Guardrails', 'cut', 2026, true), slots.probabilityRuleStartDue('Guardrails', 'raise', 2026, false), slots.probabilityRuleStartDue('Guardrails', 'raise', 2026, true, true)].join(' '),
    probabilityRuleFactSurvivorCuts: slots.probabilityRuleFactSurvivorCuts('about 2 of 100 futures', true),
    probabilityRuleFactSurvivorSteady: slots.probabilityRuleFactSurvivorSteady('your plan'),
    probabilityRuleFactSurvivorDrift: [
      slots.probabilityRuleFactSurvivorDrift('when Alex is 90', '100%', 'your plan', 'about 49 of 100 futures'),
      slots.probabilityRuleFactSurvivorDrift('when Alex is 90', '100%', 'this what-if', 'about 49 of 100 futures', 'about 7 of 100 futures'),
    ].join(' '),
    probabilityRuleFactSurvivorRanOut: [
      slots.probabilityRuleFactSurvivorRanOut('when Alex is 90', 'about 49 of 100 futures', true, 'about 32 of 100 futures', 'your plan'),
      slots.probabilityRuleFactSurvivorRanOut('when Sam is 85', 'every future', false, 'every future', 'this what-if'),
      slots.probabilityRuleFactSurvivorRanOut('when Alex is 90', 'about 49 of 100 futures', true, 'about 25 of 100 futures', 'your plan', true),
    ].join(' '),
    probabilityRuleFactSurvivorNone: slots.probabilityRuleFactSurvivorNone('when Alex is 90'),
    probabilityRuleFactSurvivorLimit: slots.probabilityRuleFactSurvivorLimit('Floor and Ceiling', '49,725', '58,500', '78,000', 'your plan'),
    probabilityRuleFactSurvivorShare: slots.probabilityRuleFactSurvivorShare('75%', '75%', true, 'your plan'),
    probabilityRuleSpoken: [
      slots.probabilityRuleSpoken('New what-if', null, 'Floor and Ceiling', 'better than 9 of 10', '9 of 10', 'With Floor and Ceiling, 1 of 10 futures has a year at 85% or less of what this what-if spends.'),
      slots.probabilityRuleSpoken('New what-if', slots.snapshotRingStopIn(2034), 'Guardrails', '8 of 10', '9 of 10', null),
    ].join(' '),
    probabilityRuleSpokenUnread: [
      slots.probabilityRuleSpokenUnread('New what-if', null, slots.probabilityRuleRowUnread('Guardrails'), slots.probabilityRuleUnreadFailed('Guardrails')),
      slots.probabilityRuleSpokenUnread('New what-if', slots.snapshotRingStopIn(2034), slots.probabilityRuleRowUnread('Guardrails'), slots.probabilityRuleUnreadFailed('Guardrails')),
    ].join(' '),
    probabilityRuleDateAround: slots.probabilityRuleDateAround(2033),
    probabilityRuleDateUnread: slots.probabilityRuleDateUnread('Guardrails'),
    probabilityRuleDateLaterNoCause: slots.probabilityRuleDateLaterNoCause('Guardrails'),
    probabilityRuleDateNoneNoCause: slots.probabilityRuleDateNoneNoCause('Guardrails', 2036),
    probabilityRuleDateNoFacts: slots.probabilityRuleDateNoFacts('Guardrails'),
    probabilityRuleDateGroup: slots.probabilityRuleDateGroup('Guardrails'),
    probabilityRuleDateRunOuts: (['fewer', 'about', 'more'] as const)
      .map((kind) => slots.probabilityRuleDateRunOuts(2033, 'Guardrails', slots.probabilityRuleRunOutsPart(kind, 19)))
      .concat(slots.probabilityRuleDateRunOuts(2026, 'Floor and Ceiling', copy.probabilityRuleRunOutsAll))
      .concat(slots.probabilityRuleDateRunOuts(null, 'Guardrails', slots.probabilityRuleRunOutsPart('about', 19)))
      .join(' '),
    probabilityRuleReacts: slots.probabilityRuleReacts('Floor and Ceiling'),
    probabilityRuleReactsShort: slots.probabilityRuleReactsShort('Guardrails'),
    probabilityRuleDateFactsHeading: slots.probabilityRuleDateFactsHeading('Guardrails', 2033, 'about 9 of 10 futures'),
    probabilityRuleDateFactsHeadingLastYear: slots.probabilityRuleDateFactsHeadingLastYear('Guardrails', 2036, 'about 8 of 10 futures'),
    probabilityRuleDateFactsHeadingNone: slots.probabilityRuleDateFactsHeadingNone('Floor and Ceiling', 2036),
    probabilityDateOddsWithout: slots.probabilityDateOddsWithout('about 9 of 10 futures', 'Guardrails', 2035),
    dateTradeoffWithout: [slots.dateTradeoffWithout('Guardrails', 1, 'around 2035', '8 of 10'), slots.dateTradeoffWithout('Floor and Ceiling', 2, 'around 2035', '7 of 10')].join(' '),
    probabilityBarAsEntered: [slots.probabilityBarAsEntered('Floor and Ceiling'), slots.probabilityBarAsEntered(null)].join(' '),
    ruleScopePlanWhere: [slots.ruleScopePlanWhere('Guardrails', true), slots.ruleScopePlanWhere('Floor and Ceiling', false)].join(' '),
    ruleScopeUnreadWhere: [slots.ruleScopeUnreadWhere('Guardrails', true), slots.ruleScopeUnreadWhere('Floor and Ceiling', false)].join(' '),
    ruleScopeCostsWhere: [
      slots.ruleScopeCostsWhere('Guardrails', { kind: 'reading', details: true, costs: true }),
      slots.ruleScopeCostsWhere('Floor and Ceiling', { kind: 'reading', details: false, costs: false }),
      slots.ruleScopeCostsWhere('Guardrails', { kind: 'date' }),
    ].join(' '),
    ruleScopePlanAlone: [slots.ruleScopePlanAlone('Guardrails', 'full'), slots.ruleScopePlanAlone('Floor and Ceiling', 'floor')].join(' '),
    ruleScopePlan: [
      slots.ruleScopePlan('Guardrails', slots.ruleScopePlanWhere('Guardrails', true), 'table', true),
      slots.ruleScopePlan('Floor and Ceiling', slots.ruleScopeCostsWhere('Floor and Ceiling', { kind: 'reading', details: true, costs: true }), true),
      slots.ruleScopePlan('Floor and Ceiling', slots.ruleScopePlanWhere('Floor and Ceiling', true), false),
      slots.ruleScopePlan('Guardrails', slots.ruleScopePlanWhere('Guardrails', true), 'table'),
      slots.ruleScopePlan('Guardrails', slots.ruleScopeCostsWhere('Guardrails', { kind: 'date' }), false),
    ].join(' '),
    ruleScopeSpendingWhere: slots.ruleScopeSpendingWhere('Guardrails'),
    ruleScopeSnapshot: (['priced', 'unpriced', 'unread'] as const).map((style) => slots.ruleScopeSnapshot('Floor and Ceiling', style)).join(' '),
    ruleScopeStrategies: [false, true].map((beside) => slots.ruleScopeStrategies('Floor and Ceiling', slots.ruleScopePlanWhere('Floor and Ceiling', true), beside)).join(' '),
    ruleScopeWhatIf: [
      slots.ruleScopeWhatIf('Guardrails', true),
      slots.ruleScopeWhatIf('Floor and Ceiling', true, true),
      slots.ruleScopeWhatIf('Guardrails', false, false, 'floor'),
      slots.ruleScopeWhatIf('Guardrails', false, true, 'floor'),
    ].join(' '),
    ruleScopeRecommended: [false, true].map((file) => slots.ruleScopeRecommended('Guardrails', file)).join(' '),
    ruleScopePaired: [
      slots.ruleScopePaired('new what-if', 'Guardrails', true, slots.ruleScopePairedWhere({ rule: 'Guardrails', side: copy.probabilityRuleSelfPlan })),
      slots.ruleScopePaired('Retire at 62', null, false, slots.ruleScopePairedWhere(null)),
      slots.ruleScopePaired('new what-if', 'Floor and Ceiling', false, slots.ruleScopePairedWhere({ rule: 'Floor and Ceiling', side: 'new what-if' })),
      slots.ruleScopePaired('recommended', 'Guardrails', false, slots.ruleScopePairedWhere(null), true),
      ...[true, false].map((styleOnly) => slots.ruleScopePaired('new what-if', 'Guardrails', styleOnly, '', false, 'floor')),
    ].join(' '),
    ruleScopePairedWhere: [slots.ruleScopePairedWhere({ rule: 'Guardrails', side: 'new what-if' }), slots.ruleScopePairedWhere(null)].join(' '),
    probabilityRuleOddsNote: [slots.probabilityRuleOddsNote('Floor and Ceiling'), slots.probabilityRuleOddsNote('Guardrails', true)].join(' '),
    analysisStyleSide: [
      slots.analysisStyleSide('New what-if', 'Guardrails', 'ring'),
      slots.analysisStyleSide('Retire at 62', 'Floor and Ceiling', 'ring'),
      slots.analysisStyleSide('Recommended', 'Guardrails', 'recommended'),
      slots.analysisStyleSide('New what-if', 'Guardrails', 'none', 'floor'),
    ].join(' '),
    analysisStyleBoth: [slots.analysisStyleBoth('Guardrails', 'ring'), slots.analysisStyleBoth('Floor and Ceiling', 'ring'), slots.analysisStyleBoth('Guardrails', 'recommended'), slots.analysisStyleBoth('Guardrails', 'none', 'floor'), slots.analysisStyleBoth('Guardrails', 'ring', APART)].join(' '),
    analysisStylePlan: [slots.analysisStylePlan('Guardrails'), slots.analysisStylePlan('Floor and Ceiling'), slots.analysisStylePlan('Guardrails', 'floor'), slots.analysisStylePlan('Guardrails', 'full', { year: 2035 }), slots.analysisStylePlan('Guardrails', 'floor', { year: 2033 }), slots.analysisStylePlan('Guardrails', 'floor', null, true)].join(' '),
    confidenceStylePlan: [slots.confidenceStylePlan('Guardrails'), slots.confidenceStylePlan('Floor and Ceiling')].join(' '),
    settingsSpendRuleHoldValue: [slots.settingsSpendRuleHoldValue('4,000', 'month'), slots.settingsSpendRuleHoldValue('48,000', 'year')].join(' '),
    settingsSpendRuleShown: [slots.settingsSpendRuleShown('Guardrails', false), slots.settingsSpendRuleShown('Guardrails', true)].join(' '),
    settingsSpendRuleNotFree: [slots.settingsSpendRuleNotFree('Guardrails', false), slots.settingsSpendRuleNotFree('Floor and Ceiling', true)].join(' '),
    settingsSpendRuleGuardrailsDoes: slots.settingsSpendRuleGuardrailsDoes(),
    settingsSpendRuleCut: [
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20'),
      slots.settingsSpendRuleCut('You', true, 80, '10', '20'),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', { kind: 'calculated', gap: { percent: '17', about: true, more: true, side: 'behind' } }, { lines: '59,600', cut: '5,960', couple: true, extras: null }),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', null, { lines: '59,600', cut: '5,960', couple: false, extras: '4,000' }),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', { kind: 'typed', start: '5', now: '4.2', times: '1.43', about: true, same: false, gap: { percent: '30', about: true, more: true, side: 'behind' } }),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', { kind: 'typed', start: '3', now: '4.2', times: '0.86', about: true, same: false, gap: { percent: '17', about: true, more: false, side: 'ahead' } }),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', { kind: 'typed', start: '4.2', now: '4.2', times: '1.2', about: true, same: true, gap: { percent: '17', about: true, more: true, side: 'behind' } }),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', { kind: 'moves', start: '5', working: true }),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', { kind: 'moves', start: null, working: false }),
      slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', { kind: 'typed', start: '5', now: '4.2', times: '1.43', about: true, same: false, gap: { percent: '30', about: true, more: true, side: 'behind' } }, null, true),
    ].join(' '),
    settingsSpendRuleRaise: [
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20'),
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20', { kind: 'calculated', gap: { percent: '25', about: false, more: true, side: 'ahead' } }, { line: '3.4', lineAbout: true, start: '4.2', startAbout: true }),
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20', null, { line: '4', lineAbout: false, start: '5', startAbout: false }),
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20', { kind: 'typed', start: '5', now: '4.2', times: '0.95', about: true, same: false, gap: { percent: '5', about: true, more: true, side: 'ahead' } }, { line: '4', lineAbout: false, start: '5', startAbout: false }, { lines: '59,600', raise: '5,960', couple: true }),
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20', { kind: 'typed', start: '6', now: '4.2', times: '1.14', about: true, same: false, gap: { percent: '13', about: true, more: false, side: 'behind' } }, { line: '4.8', lineAbout: false, start: '6', startAbout: false }, { lines: '59,600', raise: '5,960', couple: false }),
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20', { kind: 'moves', start: '5', working: true }, { line: '4', lineAbout: false, start: '5', startAbout: false }),
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20', null, { line: '8.05', lineAbout: true, start: '10.06', startAbout: false }),
      slots.settingsSpendRuleRaise('Alex', false, 80, '10', '20', { kind: 'typed', start: '5', now: '4.2', times: '0.95', about: true, same: true, gap: { percent: '5', about: true, more: true, side: 'ahead' } }, null, null, true),
    ].join(' '),
    settingsSpendRuleAgesPass: slots.settingsSpendRuleAgesPass('Alex’s', 'Jordan', 'Jordan’s'),
    settingsSpendRuleRepeat: slots.settingsSpendRuleRepeat(),
    settingsSpendRuleSkipOn: slots.settingsSpendRuleSkipOn(),
    settingsSpendRuleStartTyped: [
      slots.settingsSpendRuleStartTyped('10', null, null, undefined, false, true),
      slots.settingsSpendRuleStartTyped('5', '4.2'),
      slots.settingsSpendRuleStartTyped('4.5', null),
      slots.settingsSpendRuleStartTyped('5', '4.2', { cutBelow: '3.5', raiseAbove: '5.25', move: 'none' }),
      slots.settingsSpendRuleStartTyped('3', '4.2', { cutBelow: '3.5', raiseAbove: '5.25', move: 'cut' }),
      slots.settingsSpendRuleStartTyped('6', '4.2', { cutBelow: '3.5', raiseAbove: '5.25', move: 'raise' }),
      slots.settingsSpendRuleStartTyped('5', '4.2', { cutBelow: '3.5', raiseAbove: null, move: 'none' }, { cut: true, raise: false }),
      slots.settingsSpendRuleStartTyped('3', '4.2', { cutBelow: '3.5', raiseAbove: null, move: 'cut' }, { cut: true, raise: false }),
      slots.settingsSpendRuleStartTyped('5', '4.2', { cutBelow: null, raiseAbove: '5.25', move: 'none' }, { cut: false, raise: true }),
      slots.settingsSpendRuleStartTyped('6', '4.2', { cutBelow: null, raiseAbove: '5.25', move: 'raise' }, { cut: false, raise: true }),
      slots.settingsSpendRuleStartTyped('5', null, null, { cut: true, raise: false }),
      slots.settingsSpendRuleStartTyped('5', null, null, { cut: false, raise: true }),
      slots.settingsSpendRuleStartTyped('5', '4.2', null, { cut: false, raise: false }),
      slots.settingsSpendRuleStartTyped('5', '4.2', { cutBelow: '3.5', raiseAbove: '5.25', move: 'none' }, { cut: true, raise: true }, true),
      slots.settingsSpendRuleStartTyped('3', '4.2', { cutBelow: '3.5', raiseAbove: '5.25', move: 'cut' }, { cut: true, raise: true }, true),
    ].join(' '),
    settingsSpendRuleStartRetired: [slots.settingsSpendRuleStartRetired('4.2'), slots.settingsSpendRuleStartRetired(null), slots.settingsSpendRuleStartRetired('4.2', true), slots.settingsSpendRuleStartRetired('4.2', false, ['purchase', 'homeSale', 'loanPayoff']), slots.settingsSpendRuleStartRetired('4.2', false, [], 2026), slots.settingsSpendRuleStartRetired('4.2', true, [], 2026)].join(' '),
    settingsSpendRuleFolded: [slots.settingsSpendRuleFolded('guardrails'), slots.settingsSpendRuleFolded('floor-and-ceiling')].join(' '),
    settingsSpendRuleLimits: [
      slots.settingsSpendRuleLimits('15', '20', null),
      slots.settingsSpendRuleLimits('15', '20', { low: '5,525', high: '7,800', about: false, period: 'month', couple: true, hold: null, lines: null }),
      slots.settingsSpendRuleLimits('15', '20', { low: '66,300', high: '93,600', about: true, period: 'year', couple: false, hold: { dollars: '70,000', above: true }, lines: null }),
      slots.settingsSpendRuleLimits('15', '20', { low: '5,525', high: '7,800', about: false, period: 'month', couple: true, hold: { dollars: '3,900', above: false }, lines: null }),
      slots.settingsSpendRuleLimits('15', '20', {
        low: '50,660',
        high: '71,520',
        about: false,
        period: 'year',
        couple: true,
        hold: null,
        lines: { total: '59,600', medical: '6,000', essentials: { dollars: '41,600', above: false } },
      }),
      slots.settingsSpendRuleLimits('15', '20', {
        low: '50,660',
        high: '71,520',
        about: false,
        period: 'year',
        couple: false,
        hold: null,
        lines: { total: '59,600', medical: null, essentials: { dollars: '55,000', above: true } },
      }),
    ].join(' '),
    settingsSpendRuleLivingOnly: [slots.settingsSpendRuleLivingOnly(false), slots.settingsSpendRuleLivingOnly(true), slots.settingsSpendRuleLivingOnly(false, 'The rule')].join(' '),
    settingsSpendRuleNeverAsksBudget: [
      slots.settingsSpendRuleNeverAsksBudget('Guardrails', true),
      slots.settingsSpendRuleNeverAsksBudget('Guardrails', false),
      slots.settingsSpendRuleNeverAsksBudget('Guardrails', true, '41,600', true),
      slots.settingsSpendRuleNeverAsksBudget('Guardrails', true, '41,600', false),
    ].join(' '),
    settingsSpendRuleNeverAsksHold: [
      slots.settingsSpendRuleNeverAsksHold('Floor and Ceiling', '75'),
      slots.settingsSpendRuleNeverAsksHold('Floor and Ceiling', null),
      slots.settingsSpendRuleNeverAsksHold('Floor and Ceiling', '75', true),
    ].join(' '),
    settingsSpendRuleLowerZero: slots.settingsSpendRuleLowerZero('Floor and Ceiling'),
    settingsSpendRuleNeverAsksUnanswered: slots.settingsSpendRuleNeverAsksUnanswered('Guardrails'),
    settingsSpendRuleStarts: [slots.settingsSpendRuleStarts(true), slots.settingsSpendRuleStarts(false)].join(' '),
    settingsSpendRuleSteady: [slots.settingsSpendRuleSteady('guardrails'), slots.settingsSpendRuleSteady('floor-and-ceiling')].join(' '),
    settingsSpendRuleEnds: [slots.settingsSpendRuleEnds('guardrails', true), slots.settingsSpendRuleEnds('guardrails', false), slots.settingsSpendRuleEnds('floor-and-ceiling', false)].join(' '),
    settingsSpendRuleAfterRunOut: slots.settingsSpendRuleAfterRunOut('Guardrails'),
    settingsSpendRuleGuardrailsName: [slots.settingsSpendRuleGuardrailsName(false), slots.settingsSpendRuleGuardrailsName(true)].join(' '),
    settingsSpendRuleFloorCeilingName: [slots.settingsSpendRuleFloorCeilingName(false), slots.settingsSpendRuleFloorCeilingName(true)].join(' '),
    settingsSpendRuleOtherNote: [slots.settingsSpendRuleOtherNote('Guardrails'), slots.settingsSpendRuleOtherNote('Floor and Ceiling')].join(' '),
    settingsSpendRuleGuardrailsDefaults: slots.settingsSpendRuleGuardrailsDefaults(80, '10', '20', 80, '10', '20', true),
    settingsSpendRuleCheck: slots.settingsSpendRuleCheck(),
    settingsSpendRuleTypedShare: slots.settingsSpendRuleTypedShare(),
    settingsSpendRuleAgesCoupleM: slots.settingsSpendRuleAgesCoupleM('Alex’s'),
    settingsSpendRuleRestart: [slots.settingsSpendRuleRestart(true), slots.settingsSpendRuleRestart(false)].join(' '),
    settingsSpendRuleLimitsEach: [slots.settingsSpendRuleLimitsEach('85', '120', false, 'couple'), slots.settingsSpendRuleLimitsEach('85', '120', true, 'one'), slots.settingsSpendRuleLimitsEach('85', '120', false, null)].join(' '),
    settingsSpendRuleAloneLeastHold: slots.settingsSpendRuleAloneLeastHold('85', '75', true, '64'),
    settingsSpendRuleAloneLeastBudget: [slots.settingsSpendRuleAloneLeastBudget('85', true), slots.settingsSpendRuleAloneLeastBudget('85', false)].join(' '),
    analysisStylePair: (
      [{ kind: 'each' }, { kind: 'one', rule: 'Guardrails', side: 'the ring that shows your plan' }, { kind: 'none' }] as const
    )
      .flatMap((w) => (['full', 'floor', APART] as const).map((spends) => slots.analysisStylePair('New what-if', 'your plan', w, spends)))
      .join(' '),
    planListCopyName: slots.planListCopyName('Move to Florida', 2),
    planListNameLong: slots.planListNameLong(60),
    planListKeepAlready: slots.planListKeepAlready('Move to Florida'),
    planListKept: slots.planListKept('Move to Florida'),
    planListDeleteAsk: slots.planListDeleteAsk('Move to Florida'),
    planListMove: slots.planListMove('Move to Florida'),
    planListMoved: slots.planListMoved('Move to Florida', 2),
    planListOpenRow: slots.planListOpenRow('Move to Florida'),
    planListRowActions: slots.planListRowActions('Move to Florida'),
    oddsPoint: [
      slots.oddsPoint(2031, null, '9 of 10', 'crown', false),
      slots.oddsPoint(2029, 'floor', '9 of 10', 'dip', false),
      slots.oddsPoint(2033, 'full', 'better than 9 of 10', 'clears', true),
      slots.oddsPoint(2027, null, '6 of 10', 'below', false),
    ].join(' '),
    oddsSeriesWith: slots.oddsSeriesWith('Guardrails'),
    oddsSeriesWithout: slots.oddsSeriesWithout('Floor and Ceiling'),
    ladderCrownWithout: [...slots.ladderCrownWithout('Guardrails'), ...slots.ladderCrownWithout('Floor and Ceiling')].join(' '),
    oddsPointStyled: [
      slots.oddsPointStyled(2033, 'Guardrails', 'with', '9 of 10', 'crown', false),
      slots.oddsPointStyled(2035, 'Guardrails', 'without', '9 of 10', 'crown-without', false),
      slots.oddsPointStyled(2026, 'Floor and Ceiling', 'without', 'better than 9 of 10', 'crown-without', true),
      slots.oddsPointStyled(2029, 'Guardrails', 'with', '9 of 10', 'dip', false),
      slots.oddsPointStyled(2029, 'Guardrails', 'without', '9 of 10', 'dip', false),
      slots.oddsPointStyled(2036, 'Floor and Ceiling', 'with', 'better than 9 of 10', 'clears', true),
      slots.oddsPointStyled(2027, 'Guardrails', 'without', '6 of 10', 'below', false),
    ].join(' '),
    styledOddsNote: [slots.styledOddsNote('Guardrails', true), slots.styledOddsNote('Floor and Ceiling', false)].join(' '),
    oddsPricesLabel: [slots.oddsPricesLabel('Guardrails'), slots.oddsPricesLabel('Floor and Ceiling')].join(' '),
    confidenceShareAbout: slots.confidenceShareAbout(6),
    confidenceShareFewer: slots.confidenceShareFewer(),
    confidenceShareMore: slots.confidenceShareMore(),
    confidenceRunOutTitle: slots.confidenceRunOutTitle(),
    confidenceRunOutWithout: slots.confidenceRunOutWithout('Futures run out by this age', 'Guardrails'),
    confidenceRunOutDescription: slots.confidenceRunOutDescription(),
    confidenceRunOutTip: slots.confidenceRunOutTip('about 6 of 100 futures'),
    confidenceRunOutPoint: slots.confidenceRunOutPoint('Ages 80 and 78', 'about 6 of 100 futures'),
    confidenceRunOutBy: [slots.confidenceRunOutBy(92, 90, 'about 6 of 100 futures', true), slots.confidenceRunOutBy(92, 90, 'about 6 of 100 futures', true, 'Guardrails')].join(' '),
    confidenceRunOutWhole: [slots.confidenceRunOutWhole('every future', false), slots.confidenceRunOutWhole('every future', false, 'Guardrails')].join(' '),
    confidenceRunOutWholePast: [slots.confidenceRunOutWholePast(93, 92, 'about 12 of 100 futures', true), slots.confidenceRunOutWholePast(93, 92, 'about 12 of 100 futures', true, 'Guardrails'), slots.confidenceRunOutWholePast(93, 92, 'about 12 of 100 futures', true, 'Guardrails', slots.styledRunOutsWhole('Guardrails', { kind: 'about', n: 9 }, { kind: 'about', n: 12 }))].join(' '),
    // Act 6 · RC13a, the Profile pages and drawers.
    profileBornIn: slots.profileBornIn(1960, 66),
    profileBornInMonth: slots.profileBornInMonth('June 1960', 66, 2026),
    birthMonthAsk: [slots.birthMonthAsk(['Sam’s']), slots.birthMonthAsk(['Sam’s', 'your'])].join(' '),
    birthMonthBlank: slots.birthMonthBlank('Sam’s birth month'),
    birthMonthBlankSpousal: slots.birthMonthBlankSpousal('Sam’s'),
    birthMonthFirstPayment: slots.birthMonthFirstPayment('Sam’s', 'July 2033'),
    birthMonthFirstPaymentHeld: slots.birthMonthFirstPaymentHeld('Sam’s', 'July 2033'),
    setupStepTitle: slots.setupStepTitle(2, 'Income'),
    profileStoppedAt: slots.profileStoppedAt(65),
    profileStartsAt: slots.profileStartsAt(67, 2027),
    profilePaysSpan: [slots.profilePaysSpan(null, undefined), slots.profilePaysSpan(null, 70), slots.profilePaysSpan(66, undefined), slots.profilePaysSpan(66, 70)].join(' '),
    profilePaysThisYear: [slots.profilePaysThisYear(2026, false, undefined), slots.profilePaysThisYear(2026, false, 70), slots.profilePaysThisYear(2026, true, 62)].join(' '),
    profileEndedBefore: slots.profileEndedBefore(62, 2026),
    profileEndedAt: slots.profileEndedAt(70),
    profileRises: slots.profileRises('2'),
    profileBirthYearFirst: slots.profileBirthYearFirst('Alex’s'),
    passedLine: slots.passedLine('Sam'),
    // lane-op-c
    ssLateStartedAt: slots.ssLateStartedAt(66),
    ssLateInYear: slots.ssLateInYear(2027),
    ssLateAtAge: slots.ssLateAtAge(67),
    incomeLateKept: [slots.incomeLateKept('Sam’s', 0.5, '$6,000'), slots.incomeLateKept('Sam’s', 1, '$12,000')].join(' '),
    incomeLateEnded: slots.incomeLateEnded('Sam'),
    leftElsewhere: slots.leftElsewhere('Sam'),
    workInvestLate: slots.workInvestLate('$2,000', 'Sam'),
    netWorthLateAccounts: slots.netWorthLateAccounts('Sam’s'),
    lifeLateNotCounted: slots.lifeLateNotCounted('Sam’s'),
    pastSpendMonthsForTwo: slots.pastSpendMonthsForTwo(2026, 'Sam'),
    // [lane-op-c: goals drawers]
    healthPricesTooYoungOne: slots.healthPricesTooYoungOne(2026),
    careSaleMainOne: [slots.careSaleMainOne('500,000', '250,000', 2027), slots.careSaleMainOne('500,000', '250,000', null)].join(' '),
    retirementHoldShutHelpOne: [slots.retirementHoldShutHelpOne(2031), slots.retirementHoldShutHelpOne(undefined)].join(' '),
    retirementHoldLateOne: slots.retirementHoldLateOne('Sam’s'),
    // [lane-op-c: money drawers]
    ssLateStartedAge: slots.ssLateStartedAge('Sam’s'),
    ssLateFullAge: [slots.ssLateFullAge('Sam’s', 804), slots.ssLateFullAge('your spouse’s', 800)].join(' '),
    incomeLateAmount: slots.incomeLateAmount('Sam'),
    incomeLateAge: slots.incomeLateAge('Sam'),
    profileDepositsLate: slots.profileDepositsLate('Sam'),
    setWithdrawalsLate: slots.setWithdrawalsLate({ mid: 'Sam', possessive: 'Sam’s' }),
    homeSalePaidLate: slots.homeSalePaidLate({ mid: 'Sam', possessive: 'Sam’s' }),
    accountBasisLate: slots.accountBasisLate('Sam'),
    inheritedLeftToLegendOne: slots.inheritedLeftToLegendOne('Sam'),
    homeSaleLateTwoYears: slots.homeSaleLateTwoYears('500,000', 'Sam', 2027),
    // [lane-op-c: expenses drawers]
    oopHintOne: slots.oopHintOne('3,400'),
    spendStyleAgePastOne: [slots.spendStyleAgePastOne('cut', 68, 2026, false), slots.spendStyleAgePastOne('raise', 68, 2026, true)].join(' '),
    workingCostBelowBudgetOne: slots.workingCostBelowBudgetOne('60,000', '63,000'),
    passedPictureNow: [slots.passedPictureNow('$63,000', true), slots.passedPictureNow('$63,000', false)].join(' '),
    // [lane-op-c: blueprint]
    bpSurvivorStart: [slots.bpSurvivorStart(2027, false), slots.bpSurvivorStart(2024, true)].join(' '),
    // end lane-op-c
    passedSpendingNow: [slots.passedSpendingNow('$61,000'), slots.passedSpendingNow('$61,000', true)].join(' '),
    passedLineYears: slots.passedLineYears(2026),
    passedLossHalf: slots.passedLossHalf('$4,000'),
    passedGivingNow: slots.passedGivingNow('$3,000'),
    passedIn: slots.passedIn(2026),
    passedYearMoveFirst: [slots.passedYearMoveFirst(2026, 2027), slots.passedYearMoveFirst(2026, 2027, true)].join(' '),
    passedYearBeforeBirth: slots.passedYearBeforeBirth('Sam'),
    passedStartedLegend: slots.passedStartedLegend('Sam'),
    passedTooYoung: slots.passedTooYoung('Sam', 61),
    passedStartedAgeLabel: slots.passedStartedAgeLabel('Sam'),
    passedStartedAgeRange: [slots.passedStartedAgeRange(66), slots.passedStartedAgeRange(62)].join(' '),
    passedSurvivorAgeFrom: slots.passedSurvivorAgeFrom(68),
    passedUndoCards: slots.passedUndoCards(['Retirement expenses', 'Health care before Medicare']),
    // lane-op-a: the results pages for the one of a couple who is left.
    trayRothLineDetailMedicareOne: slots.trayRothLineDetailMedicareOne('109,000', 2027, '81', 2029),
    rdRuleCareStepOne: slots.rdRuleCareStepOne(2044),
    survivorBenefitNextYear: [slots.survivorBenefitNextYear('your spouse', 2027), slots.survivorBenefitNextYear('Sam', null)].join(' '),
    ownBenefitReplacesSurvivorIn: slots.ownBenefitReplacesSurvivorIn('July 2027'),
    ownBenefitReplacesSurvivorHeld: slots.ownBenefitReplacesSurvivorHeld('July 2027'),
    profileMoveClaimYear: slots.profileMoveClaimYear('Sam’s Social Security', 2031, 2030, 67),
    profileMoveStartsLater: slots.profileMoveStartsLater('Sam’s pension', 2027),
    profileMovePaysNow: slots.profileMovePaysNow('Sam’s pension', 2027),
    profileMoveStartsSooner: slots.profileMoveStartsSooner('Sam’s pension', 2026, 2027),
    profileMovePaysThisYear: [slots.profileMovePaysThisYear('Sam’s pension', 2026, false, 70), slots.profileMovePaysThisYear('Sam’s pension', 2026, true, 65)].join(' '),
    profileMoveEndedBefore: slots.profileMoveEndedBefore('Sam’s pension', 64, 2026),
    incomeTimingNow: slots.incomeTimingNow(2026),
    profileMoveEnded: slots.profileMoveEnded('Sam’s pension', 70),
    profileMovePaysAgain: slots.profileMovePaysAgain('Sam’s pension', 70),
    profileWorkUnanswered: [slots.profileWorkUnanswered('Sam’s'), slots.profileWorkUnanswered('your')].join(' '),
    profileSalaryOf: slots.profileSalaryOf('Alex’s'),
    profileSocialSecurityOf: slots.profileSocialSecurityOf('your'),
    profileWorkInvestOf: slots.profileWorkInvestOf('Alex’s'),
    workInvestOnlyWhileWorks: [slots.workInvestOnlyWhileWorks('Alex', false), slots.workInvestOnlyWhileWorks('you', true)].join(' '),
    profileNewAccountTitle: slots.profileNewAccountTitle('Roth IRA'),
    profileNewIncomeTitle: slots.profileNewIncomeTitle('Pension'),
    profileMixLine: slots.profileMixLine(60, 30, 10),
    profileMixFund: slots.profileMixFund('VTI', 'Vanguard Total Stock Market'),
    profileMixFundYours: slots.profileMixFundYours('ABCDX'),
    profileMixStock: slots.profileMixStock('ZZZQ'),
    profileMixHolds: [slots.profileMixHolds(['VTI']), slots.profileMixHolds(['VTI', 'BND', 'cash']), slots.profileMixHolds(['VTI', 'BND', 'VXUS', 'ZZZQ', 'cash'])].join(' · '),
    tickerWhat: slots.tickerWhat('ZZZQ'),
    holdingLine: slots.holdingLine(2),
    holdingNamed: slots.holdingNamed(2),
    holdingRemove: slots.holdingRemove('VTI'),
    holdingRemoveLine: slots.holdingRemoveLine(2),
    holdingsSum: slots.holdingsSum('90,000'),
    holdingsSumReplaces: slots.holdingsSumReplaces('100,000'),
    holdingsSumSoFar: slots.holdingsSumSoFar('60,000'),
    holdingsBasisSum: [slots.holdingsBasisSum('60,000', true), slots.holdingsBasisSum('60,000', false)].join(' '),
    holdingsBasisReplaces: slots.holdingsBasisReplaces('55,000'),
    holdingsBasisTyped: slots.holdingsBasisTyped('55,000'),
    holdingsBasisOwed: [slots.holdingsBasisOwed(['VTI']), slots.holdingsBasisOwed(['VTI', 'BND', 'holding 3'])].join(' '),
    errHoldingTicker: slots.errHoldingTicker(2),
    errHoldingDollars: slots.errHoldingDollars('VTI'),
    errHoldingTwice: slots.errHoldingTwice('VTI'),
    errClassifierSum: slots.errClassifierSum('110'),
    errHoldingSplit: slots.errHoldingSplit('ZZZQ', slots.errClassifierSum('110')),
    assetSingleStocks: [slots.assetSingleStocks('$40,000', 8), slots.assetSingleStocks('$400', 0)].join(' '),
    profileFundKnown: slots.profileFundKnown('Vanguard Total Stock Market', 99, 0, 1),
    profileAccountMeta: slots.profileAccountMeta('Pre-tax', 'Alex'),
    profileInvestmentTotal: slots.profileInvestmentTotal('Investment', '$1,120,000'),
    netWorthDebt: slots.netWorthDebt('$300,000'),
    loanRowMeta: slots.loanRowMeta('Both of you', 'January 2026'),
    loanRowLastPayment: slots.loanRowLastPayment(2055),
    loanRowPaidOffEarly: slots.loanRowPaidOffEarly(2036),
    loanBalanceReadIn: slots.loanBalanceReadIn('January 2026'),
    errLoanRate: slots.errLoanRate('0', '30'),
    errLoanNeverPaidOff: slots.errLoanNeverPaidOff('1,500'),
    errLoanPayoffPast: slots.errLoanPayoffPast(2026),
    errLoanOutlivesWalk: slots.errLoanOutlivesWalk(100),
    errLoanPayoffAfterNatural: slots.errLoanPayoffAfterNatural('December 2055'),
    loanPayoffReadBack: slots.loanPayoffReadBack('1,798.65', 'December 2055'),
    loanLumpReadBack: slots.loanLumpReadBack(2036, '251,057'),
    loanPayoffPassed: slots.loanPayoffPassed(2026),
    loanLeaveOutW: slots.loanLeaveOutW('84,000', '21,584'),
    bandLoansOnTop: [slots.bandLoansOnTop(2055), slots.bandLoansOnTop(null)].join(' '),
    spendLoansLeftOut: slots.spendLoansLeftOut(['Mortgage', 'Car loan']),
    purchaseBeforePlan: slots.purchaseBeforePlan(2026),
    purchaseAfterPlan: slots.purchaseAfterPlan(2076),
    errPurchaseYearRange: [slots.errPurchaseYearRange(2026, 2076), slots.errPurchaseYearRange(2026, undefined)].join(' '),
    purchaseRateReadBack: (['slower', 'faster', 'same'] as const).map((pace) => slots.purchaseRateReadBack(pace, 2031, '40,000')).join(' '),
    bandPurchasesOnTop: [slots.bandPurchasesOnTop(['New car', 'Big trip']), slots.bandPurchasesOnTop(['A', 'B', 'C', 'D'])].join(' '),
    cushionPurchase: slots.cushionPurchase(2026, 'New car', '$40,000'),
    workingLedgerEventPurchase: slots.workingLedgerEventPurchase('New car'),
    workingLedgerBeforePurchases: slots.workingLedgerBeforePurchases(['New car', 'Big trip']),
    workingLedgerPurchaseOn: slots.workingLedgerPurchaseOn(['New car', 'Big trip']),
    bpLoanNote: slots.bpLoanNote('January 2026', slots.loanRowLastPayment(2055)),
    profileRowLimit: slots.profileRowLimit(Number.NaN),
    profileLimitShared: slots.profileLimitShared('Alex', '$31,000', slots.profileLimitFamilyPlan(), Number.NaN),
    accountHsaTaken: slots.accountHsaTaken('Sam’s'),
    accountKindDrops: slots.accountKindDrops(['funds', 'ticker', 'mix', 'basis', 'forms'], true),
    profileLimitFamilyPlan: slots.profileLimitFamilyPlan(),
    stopsLabel: [slots.stopsLabel('Alex', false), slots.stopsLabel(copy.personYou, true)].join('. '),
    stopIntroOne: [slots.stopIntroOne('Alex', false), slots.stopIntroOne('you', true)].join(' '),
    stopWhenLegend: [slots.stopWhenLegend('Alex', false), slots.stopWhenLegend('you', true)].join(' '),
    stopWhenRow: [slots.stopWhenRow('Alex', false), slots.stopWhenRow('you', true)].join('. '),
    stopAtAge: slots.stopAtAge(63),
    stopIn: slots.stopIn('May 2031'),
    stopInAt: slots.stopInAt('May 2031', 63),
    stopInYearTurning: [slots.stopInYearTurning('January 2030', 'Alex', false, 62), slots.stopInYearTurning('January 2030', 'you', true, 62)].join('. '),
    stopLastPay: [slots.stopLastPay('April'), slots.stopLastPay('December 2029')].join(' '),
    stopBlankMonth: [slots.stopBlankMonth('Alex’s', 2031), slots.stopBlankMonth('your', 2031)].join(' '),
    stopsWork: slots.stopsWork(slots.stopInAt('May 2031', 63)),
    hasStopped: [slots.hasStopped('Alex', false), slots.hasStopped('You', true)].join('. '),
    laterJobCounted: [slots.laterJobCounted('Alex has stopped', 'Sam’s', '20,000'), slots.laterJobCounted(copy.firstStopCame, 'your', '20,000')].join(' '),
    laterJobCosts: [slots.laterJobCosts('Alex has stopped'), slots.laterJobCosts(copy.firstStopCame)].join(' '),
    salaryLaterJob: [slots.salaryLaterJob('Alex has stopped', '20,000'), slots.salaryLaterJob(copy.firstStopCame, '20,000')].join(' '),
    saveCountsLaterJob: [slots.saveCountsLaterJob('Sam’s', '20,000'), slots.saveCountsLaterJob('your', '20,000')].join(' '),
    saveDropsMainPay: [slots.saveDropsMainPay('Sam’s', true), slots.saveDropsMainPay('your', false)].join(' '),
    saveAsksWorkingCost: [slots.saveAsksWorkingCost('Sam', false), slots.saveAsksWorkingCost('you', true)].join(' '),
    stopsSameYearJob: [slots.stopsSameYearJob('Sam’s'), slots.stopsSameYearJob('your')].join(' '),
    stopsSameYearExpenses: slots.stopsSameYearExpenses('December 2030'),
    stopsLater: [slots.stopsLater('Alex', false, 'Sam', false, 'January 2034'), slots.stopsLater('you', true, 'your spouse', false, 'January 2034'), slots.stopsLater('your spouse', false, 'you', true, 'January 2034')].join(' '),
    changeAfterStop: [slots.changeAfterStop('Alex’s'), slots.changeAfterStop('your')].join('. '),
    staleLastStop: [slots.staleLastStop('Sam', false, null, 'January 2034', false), slots.staleLastStop(copy.personYou, true, '20,000', 'January 2034', true), slots.staleLastStop('Sam', false, null, 'January 2034', true, true)].join(' '),
    staleStopPassed: [slots.staleStopPassed(['Alex']), slots.staleStopPassed(['Alex', 'Sam'])].join(' '),
    bandCountsWorkingYearsTyped: [slots.bandCountsWorkingYearsTyped('60,000', '50,000', false), slots.bandCountsWorkingYearsTyped('60,000', '50,000', true, 'Guardrails', true)].join(' '),
    stopTooEarly: slots.stopTooEarly(2027),
    stopTooLate: [slots.stopTooLate(2037, true), slots.stopTooLate(2037, false)].join(' '),
    stopTooFarApart: slots.stopTooFarApart(20, 2050),
    stopKept: [slots.stopKept(copy.stopWayMonth, 'January 2030'), slots.stopKept(copy.stopWayAge, slots.stopKeptAge(63))].join(' '),
    stopKeptAge: slots.stopKeptAge(63),
    profileMoveStop: [slots.profileMoveStop('Alex', false, 'May 2031', 'May 2029'), slots.profileMoveStop('you', true, 'May 2031', 'May 2029')].join(' '),
    laterStopYearsValue: slots.laterStopYearsValue(4),
    laterStopYearsRange: slots.laterStopYearsRange(1, 20),
    laterStopYearsHelp: [slots.laterStopYearsHelp('Alex'), slots.laterStopYearsHelp(copy.laterStopFirst)].join(' '),
    laterStopCoversNoNote: [slots.laterStopCoversNoNote('Alex'), slots.laterStopCoversNoNote('Alex', true), slots.laterStopCoversNoNote('Alex', false, true)].join(' '),
    irmaaSeedLabel: slots.irmaaSeedLabel(2024),
    irmaaSeedEstimateHelp: slots.irmaaSeedEstimateHelp(2026),
    errIrmaaSeedOlderBlank: slots.errIrmaaSeedOlderBlank(2025, 2026),
    profileLimitFamilyIra: slots.profileLimitFamilyIra(),
    profileLimitFamilyHsa: slots.profileLimitFamilyHsa(),
    profileLimitNone: slots.profileLimitNone(),
    profileRefusedElsewhere: slots.profileRefusedElsewhere('Alex’s 401(k)', 'That’s more than this year’s legal contribution limit.'),
    profileRefusedHidden: slots.profileRefusedHidden('Deposit each year', 'That’s more than this year’s legal contribution limit.'),
    // Act 6 · RC13b, Expenses and Goals.
    profileRetirementOf: slots.profileRetirementOf('Alex’s'),
    profileExtrasOf: slots.profileExtrasOf('your'),
    careRowOf: slots.careRowOf('Alex’s'),
    careRowValue: slots.careRowValue('Home care', '80,080', 2),
    careSaleMain: slots.careSaleMain('500,000', '250,000'),
    careYearsItem: slots.careYearsItem(2),
    estatePasses: [slots.estatePasses('you', true), slots.estatePasses('Sam', false)].join(' '),
    estateThen: slots.estateThen('Sam passes'),
    estateHeading: slots.estateHeading('you pass', 2050),
    estateHeadingBoth: slots.estateHeadingBoth(2050),
    estateSurvivorHas: [slots.estateSurvivorHas('you', true), slots.estateSurvivorHas('Sam', false)].join(' '),
    estatePretaxNow: slots.estatePretaxNow('Alex’s', 'Sam’s'),
    estatePretaxAlready: slots.estatePretaxAlready('Sam’s'),
    estatePayout: slots.estatePayout('Alex’s life insurance', 2051),
    estatePayoutLeftOut: slots.estatePayoutLeftOut('Alex’s life insurance'),
    estateAllToOne: [slots.estateAllToOne('Sam', true), slots.estateAllToOne('Sam', false)].join(' '),
    estateHeirTaxed: slots.estateHeirTaxed('~$249,000'),
    estateBetween: [slots.estateBetween('Sam', false, 8), slots.estateBetween('you', true, 1)].join(' '),
    estateBetweenRunsOut: slots.estateBetweenRunsOut('Sam', false, 8, 2054),
    estateBetweenNone: slots.estateBetweenNone('Sam', false, 8),
    estateBetweenYears: slots.estateBetweenYears('Sam', false, 8),
    estateHeld: slots.estateHeld(2032),
    estateLoansUnpaid: slots.estateLoansUnpaid(2041),
    estateLoansNotOff: slots.estateLoansNotOff(2050, '30,000'),
    estateNextMissing: slots.estateNextMissing(2036),
    estateUnplaced: [slots.estateUnplaced(2036, 'Selling the house', '50,000', false, true), slots.estateUnplaced(2036, 'Your home', '50,000', true, false)].join(' '),
    heirNumbered: slots.heirNumbered(1),
    heirDelete: slots.heirDelete('Riley'),
    heirsSum: [slots.heirsSum('100%', true), slots.heirsSum('90%', false)].join(' '),
    errHeirShares: slots.errHeirShares('90%'),
    lifeRowOf: slots.lifeRowOf('Pat’s'),
    lifeInsuranceOf: slots.lifeInsuranceOf('Pat’s'),
    lifeWorkEnd: slots.lifeWorkEnd('Pat', false),
    lifeRowValue: slots.lifeRowValue('500,000', { kind: 'work', mid: 'you', you: true }),
    lifeAgeLabel: slots.lifeAgeLabel('Pat’s'),
    lifeAgeRange: slots.lifeAgeRange(56, 119),
    lifePaysLegend: slots.lifePaysLegend('your spouse'),
    lifePaysSomeoneElseOf: slots.lifePaysSomeoneElseOf('Pat’s'),
    lifeNeverPays: (['ended', 'stopped'] as const).flatMap((why) => [slots.lifeNeverPays(why, null, 'you', true), slots.lifeNeverPays(why, 'Pat’s', 'Pat', false)]).join(' '),
    lifeWorkMainJob: [slots.lifeWorkMainJob(null), slots.lifeWorkMainJob('Pat’s')].join(' '),
    careSurveyHelp: slots.careSurveyHelp(2025, 2025) + ' / ' + slots.careSurveyHelp(2025, 2027),
    careOddsPlan: slots.careOddsPlan(null) + ' / ' + slots.careOddsPlan({ rule: 'Guardrails', track: 'full' }) + ' / ' + slots.careOddsPlan({ rule: 'Guardrails', track: 'floor' }),
    careOddsSame: slots.careOddsSame('9 of 10'),
    careOddsSameAtFloor: slots.careOddsSameAtFloor('0 of 10'),
    careOddsStyle: slots.careOddsStyle('Guardrails'),
    careGrowthHelp: slots.careGrowthHelp('1.14'),
    careHealthNotePartial: slots.careHealthNotePartial('Alex', 'Sam'),
    profileLeftOverIn: slots.profileLeftOverIn(2026),
    profileShortIn: slots.profileShortIn(2026),
    profileBudgetLineOf: slots.profileBudgetLineOf(2),
    // The Living drawer's spending style (the reacting-spending plan's U6).
    spendStyleCutAgeLabel: slots.spendStyleCutAgeLabel('Alex', false),
    spendStyleRaiseAgeLabel: slots.spendStyleRaiseAgeLabel('Alex', false),
    spendStyleEssentials: [
      slots.spendStyleEssentials(true, true),
      slots.spendStyleEssentials(false, true),
      slots.spendStyleEssentials(true, true, '41,600', true),
      slots.spendStyleEssentials(true, true, '41,600', false),
      slots.spendStyleEssentials(false, false),
      slots.spendStyleEssentials(false, true, null, true, true),
    ].join(' '),
    spendStyleFolded: slots.spendStyleFolded('Keeps pace with inflation'),
    spendStyleAgesWhose: slots.spendStyleAgesWhose('Alex’s', 'Sam', 'Sam’s'),
    spendStyleAgePast: [
      slots.spendStyleAgePast('cut', 'Alex', false, 68, 'Sam', 'Sam’s', null, 2026, false),
      slots.spendStyleAgePast('raise', 'Alex', false, 68, 'Sam', 'Sam’s', 70, 2026, true),
      slots.spendStyleAgePast('cut', 'You', true, 68, 'your spouse', 'your spouse’s', null, 2026, true),
      slots.spendStyleAgePast('raise', 'You', true, 68, 'your spouse', 'your spouse’s', 70, 2026, false),
    ].join(' '),
    spendStyleStartThisYear: [slots.spendStyleStartThisYear('4.1'), slots.spendStyleStartThisYear(null), slots.spendStyleStartThisYear(null, true), slots.spendStyleStartThisYear('4.1', false, 2026), slots.spendStyleStartThisYear(null, false, 2026)].join(' '),
    spendStyleRaiseTriggerHelp: [
      slots.spendStyleRaiseTriggerHelp(null, null),
      slots.spendStyleRaiseTriggerHelp('20', null),
      slots.spendStyleRaiseTriggerHelp('20', { percent: '4.2', line: '3.4', lineAbout: true, startAbout: true }),
      slots.spendStyleRaiseTriggerHelp('20', { percent: '5', line: '4', lineAbout: false, startAbout: false }),
      slots.spendStyleRaiseTriggerHelp('20', { percent: '5', line: '4', lineAbout: false, startAbout: false }, { percent: '4.2', above: true }),
      slots.spendStyleRaiseTriggerHelp('20', { percent: '6', line: '4.8', lineAbout: false, startAbout: false }, { percent: '4.2', above: false }),
    ].join(' '),
    spendStyleTriggerTimes: [
      slots.spendStyleTriggerTimes('cut', '1.2'),
      slots.spendStyleTriggerTimes('raise', '0.8'),
      slots.spendStyleTriggerTimes('cut', '1.2', { kind: 'calculated', gap: { percent: '17', about: true, more: true, side: 'behind' } }),
      slots.spendStyleTriggerTimes('raise', '0.8', { kind: 'calculated', gap: { percent: '25', about: false, more: true, side: 'ahead' } }),
      slots.spendStyleTriggerTimes('cut', '1.2', { kind: 'typed', start: '5', now: '4.2', times: '1.43', about: true, same: false, gap: { percent: '30', about: true, more: true, side: 'behind' } }),
      slots.spendStyleTriggerTimes('cut', '1.2', { kind: 'typed', start: '3', now: '4.2', times: '0.86', about: true, same: false, gap: { percent: '17', about: true, more: false, side: 'ahead' } }),
      slots.spendStyleTriggerTimes('cut', '1.2', { kind: 'typed', start: '4.2', now: '4.2', times: '1.2', about: true, same: true, gap: { percent: '17', about: true, more: true, side: 'behind' } }),
      slots.spendStyleTriggerTimes('raise', '0.8', { kind: 'typed', start: '5', now: '4.2', times: '0.95', about: true, same: false, gap: { percent: '5', about: true, more: true, side: 'ahead' } }),
      slots.spendStyleTriggerTimes('raise', '0.8', { kind: 'typed', start: '6', now: '4.2', times: '1.14', about: true, same: false, gap: { percent: '13', about: true, more: false, side: 'behind' } }),
      slots.spendStyleTriggerTimes('cut', '1.2', { kind: 'moves', start: '5', working: true }),
      slots.spendStyleTriggerTimes('raise', '0.8', { kind: 'moves', start: null, working: false }),
    ].join(' '),
    spendStyleCutDollars: [slots.spendStyleCutDollars('59,600', '5,960', true, null), slots.spendStyleCutDollars('59,600', '5,960', false, '4,000')].join(' '),
    spendStyleRaiseDollars: [slots.spendStyleRaiseDollars('59,600', '5,960', true), slots.spendStyleRaiseDollars('59,600', '5,960', false)].join(' '),
    spendStyleUpperReadBack: [
      slots.spendStyleUpperReadBack({ high: '7,800', about: false, period: 'month', couple: true, lines: null }),
      slots.spendStyleUpperReadBack({ high: '93,600', about: true, period: 'year', couple: false, lines: null }),
      slots.spendStyleUpperReadBack({ high: '71,520', about: false, period: 'year', couple: true, lines: { total: '59,600', medical: '6,000' } }),
      slots.spendStyleUpperReadBack({ high: '71,520', about: false, period: 'year', couple: false, lines: { total: '59,600', medical: null } }),
    ].join(' '),
    spendStyleShown: slots.spendStyleShown('Guardrails'),
    spendStyleLowerReadBack: [
      slots.spendStyleLowerReadBack({ low: '5,525', about: false, period: 'month', couple: true, stop: null, lines: null }),
      slots.spendStyleLowerReadBack({ low: '66,300', about: true, period: 'year', couple: false, stop: { dollars: '70,000', above: true }, lines: null }),
      slots.spendStyleLowerReadBack({ low: '5,525', about: false, period: 'month', couple: true, stop: { dollars: '3,900', above: false }, lines: null }),
      slots.spendStyleLowerReadBack({ low: '50,660', about: false, period: 'year', couple: true, stop: { dollars: '41,600', above: false }, lines: { total: '59,600', medical: '6,000' } }),
      slots.spendStyleLowerReadBack({ low: '50,660', about: false, period: 'year', couple: false, stop: { dollars: '55,000', above: true }, lines: { total: '59,600', medical: null } }),
    ].join(' '),
    spendStyleHoldLabel: slots.spendStyleHoldLabel('month'),
    spendStyleHoldHelp: slots.spendStyleHoldHelp('5,000', '417'),
    errSpendStyleHoldAbove: slots.errSpendStyleHoldAbove('8,000', 'month'),
    errSpendStyleHoldBelow: slots.errSpendStyleHoldBelow('5,000', '417'),
    errSpendStyleAge: slots.errSpendStyleAge(50, 120),
    errSpendStyleShare: slots.errSpendStyleShare('1', '100'),
    errSpendStyleStartRate: slots.errSpendStyleStartRate('0', '20'),
    errSpendStyleEscapeNoHold: [slots.errSpendStyleEscapeNoHold('Guardrails'), slots.errSpendStyleEscapeNoHold('Floor and Ceiling')].join(' '),
    // Act 6 · RC15, Profile → Blueprint.
    bpAge: slots.bpAge(66),
    bpAgeOf: slots.bpAgeOf('Alex', 63),
    bpAges: slots.bpAges(['Alex 63', 'Sam 65']),
    bpRowValue: slots.bpRowValue('Yearly pay', '$150,000'),
    bpNoAccounts: [slots.bpNoAccounts('your'), slots.bpNoAccounts('Sam’s')].join(' '),
    bpNoDepositAccount: [slots.bpNoDepositAccount('Sam’s', { menu: 'Add', item: 'Account' }), slots.bpNoDepositAccount('your', null)].join(' '),
    bpMedicareOf: slots.bpMedicareOf('your spouse’s'),
    bpClaimAt: slots.bpClaimAt(67),
    bpLineFrom: slots.bpLineFrom('12,000', 2026),
    bpLineSpan: [slots.bpLineSpan('12,000', 5, 2030), slots.bpLineSpan('12,000', 1, 2026)].join(' '),
    bpLineOnward: slots.bpLineOnward('12,000'),
    bpLineFor: [slots.bpLineFor('12,000', 5), slots.bpLineFor('12,000', 1)].join(' '),
    bpLineEveryFrom: slots.bpLineEveryFrom('40,000', 5, 2026),
    bpLineSameDollars: slots.bpLineSameDollars('$20,000 a year, from 2026 on', false),
    bpLineSameDollarsOnce: slots.bpLineSameDollarsOnce('$9,600 once, in 2026'),
    bpLineRising: slots.bpLineRising('$6,000 a year, from 2026 on', 2026, '8'),
    bpLineEveryTimes: slots.bpLineEveryTimes('40,000', 5, 3, 2036),
    bpLineOnceIn: slots.bpLineOnceIn('40,000', 2026),
    bpLineEveryOnward: slots.bpLineEveryOnward('40,000', 5),
    bpLineEveryTimesAfter: slots.bpLineEveryTimesAfter('40,000', 5, 3),
    bpLineOnce: slots.bpLineOnce('40,000'),
    bpKeepsWorking: [slots.bpKeepsWorking(1, 'Alex'), slots.bpKeepsWorking(3, copy.laterStopFirst)].join(' '),
    bpAfterStop: [slots.bpAfterStop(0), slots.bpAfterStop(1), slots.bpAfterStop(3), slots.bpAfterStop(0, true), slots.bpAfterStop(3, true)].join(' '),
    bpHidden: slots.bpHidden(['Roth', 'HSA']),
    // Act 6 · RC17, Analysis's Comparisons, Savings and Retirement Details tabs.
    analysisAges: [slots.analysisAges([66]), slots.analysisAges([66, 64])].join(' '),
    analysisAgeOf: [slots.analysisAgeOf('Sam’s', 91), slots.analysisAgeOf('your spouse’s', 91)].join(' '),
    analysisPercent: slots.analysisPercent('4.2'),
    analysisPercentPoint: slots.analysisPercentPoint('Alex’s age', 70, 'Withdrawal rate', '4.2'),
    analysisEndWord: slots.analysisEndWord(2049),
    analysisRanOut: everyMarket((market) => [
      slots.analysisRanOut([{ name: 'new what-if', year: 2049 }], market, 2049),
      slots.analysisRanOut([{ name: 'new what-if', year: 2049 }, { name: 'your plan', year: 2052 }], market, 2049),
      slots.analysisRanOut([{ name: 'your plan', year: 2049 }], market, null),
      slots.analysisRanOut([{ name: 'your plan', year: 2044 }], market, 2043, true, true),
      slots.analysisRanOut([{ name: 'your plan', year: 2056 }], market, null, true, false, { ages: 'Alex’s age 91', year: 2059 }),
      slots.analysisRanOut([{ name: 'your plan', year: 2058 }], market, 2058, false, false, null, [{ title: 'New what-if', year: 2059 }]),
      slots.analysisRanOut([{ name: 'your plan', year: 2044 }], market, 2043, true, true, null, [], { tracks: ['full'] }),
      slots.analysisRanOut([{ name: 'your plan', year: 2044 }], market, null, true, false, null, [], { rule: 'Guardrails' }),
      slots.analysisRanOut([{ name: 'new what-if', year: 2049 }, { name: 'your plan', year: 2044 }], market, 2043, true, true, null, [], { tracks: ['floor', 'full'] }),
    ].join(' ')),
    cmpWhen: [slots.cmpWhen(2056, null), slots.cmpWhen(2058, { kind: 'end' }), slots.cmpWhen(2050, { kind: 'axis', age: 'Alex’s age 85' })].join(' '),
    cmpMoreAt: everyMarket((market) => [
      slots.cmpMoreAt('New what-if', '120,000', 'more', 'ages 90 and 88', '2056', 'your plan', market),
      slots.cmpMoreAt('New what-if', '0', 'same', 'age 90', '2056', 'your plan', market),
      slots.cmpMoreAt('New what-if', '84,000', 'less', 'Sam’s age 91', '2058, the chart’s last year', 'your plan', market),
    ].join(' ')),
    cmpSpending: [
      slots.cmpSpending('full', slots.cmpOneAt('your plan', '1,200,000', 'ages 90 and 88', '2056', 'steady'), null),
      slots.cmpSpending('floor', slots.cmpOneAt('your plan', '1,200,000', 'ages 90 and 88', '2056', 'steady'), null),
      slots.cmpSpending('full', slots.cmpOneAt('your plan', '960,000', 'Alex’s age 91', '2059', 'steady'), { year: 2035 }),
      slots.cmpSpending('floor', slots.cmpOneAt('your plan', '900,000', 'Alex’s age 91', '2059', 'steady'), { year: 2033 }),
    ].join(' '),
    cmpOneAt: everyMarket((market) => slots.cmpOneAt('Your plan', '1,200,000', 'ages 90 and 88', '2056', market)),
    analysisEndWordLines: slots.analysisEndWordLines(2049).join(' '),
    analysisEndAt: slots.analysisEndAt(2059),
    analysisYears: [slots.analysisYears([2028]), slots.analysisYears([2028, 2029]), slots.analysisYears([2026, 2027, 2028, 2029]), slots.analysisYears([2026, 2028, 2029])].join(' '),
    cmpTaxLeftOut: [
      slots.cmpTaxLeftOut([{ years: '2028 and 2029', stopped: 'new what-if', working: 'your plan' }]),
      slots.cmpTaxLeftOut([{ years: '2026', stopped: 'your plan', working: 'Early out' }, { years: '2028 and 2029', stopped: 'Early out', working: 'your plan' }]),
    ].join(' '),
    cmpTaxMore: everyMarket((market) => [
      slots.cmpTaxMore('new what-if', '24,000', 'less', 2033, 2056, 'your plan', market),
      slots.cmpTaxMore('new what-if', '0', 'same', 2033, 2056, 'your plan', market),
      slots.cmpTaxMore('new what-if', '1,000', 'more', 2035, 2035, 'your plan', market),
    ].join(' ')),
    cmpTaxOne: everyMarket((market) => [slots.cmpTaxOne('your plan', '240,000', 2031, 2056, market), slots.cmpTaxOne('your plan', '4,000', 2035, 2035, market)].join(' ')),
    cmpTaxNoShared: everyMarket((market) => [
      slots.cmpTaxNoShared(market),
      slots.cmpTaxNoShared(market, '2026 through 2040, when you still work in your plan but not in new what-if'),
      slots.cmpTaxNoShared(market, '2028 through 2059, when you still work in your plan but not in new what-if', 2028),
    ].join(' ')),
    cmpTaxStartsAfter: slots.cmpTaxStartsAfter(2030, '2028 and 2029, when you still work in your plan but not in new what-if'),
    cmpTaxConversionBefore: everyMarket((market) => slots.cmpTaxConversionBefore(2030, '2028 and 2029, when you still work in your plan but not in new what-if', market)),
    cmpTaxWorkingCounted: (['counted', 'in-w', 'maybe-in-w', 'in-w-first', 'maybe-in-w-first'] as const).map((s) => slots.cmpTaxWorkingCounted('2026 through 2029', s)).join(' '),
    cmpTaxOneWorkingSavings: everyMarket((market) => slots.cmpTaxOneWorkingSavings('your plan', '6,900', '2030', market)),
    cmpOneRanOut: everyMarket((market) => [slots.cmpOneRanOut('Your plan', 'age 90', '2051, the chart’s last year', market), slots.cmpOneRanOut('Your plan', 'Alex’s age 88', '2056', market, { ages: 'Alex’s age 91', year: 2059 })].join(' ')),
    cmpSteadyMiddle: [slots.cmpSteadyMiddle(2058, '1,470,000', 'more'), slots.cmpSteadyMiddle(2058, '980,000', 'less'), slots.cmpSteadyMiddle(2058, '0', 'less')].join(' '),
    analysisSteadyBesideMiddle: [true, false].map((f) => slots.analysisSteadyBesideMiddle(slots.cmpSteadyMiddle(2058, '1,470,000', 'more'), f)).join(' '),
    cmpSteadyLow: [
      slots.cmpSteadyLow(2058, true, '190,000', null),
      slots.cmpSteadyLow(2058, true, '190,000', { words: 'about 6 of 100 futures', plural: true }),
      slots.cmpSteadyLow(2058, true, '190,000', { words: 'fewer than 1 of 100 futures', plural: true }),
      slots.cmpSteadyLow(2058, true, '190,000', { words: 'every future', plural: false }),
      slots.cmpSteadyLow(2058, true, null, null),
      slots.cmpSteadyLow(2058, false, null, null, 'half'),
      slots.cmpSteadyLow(2049, true, null, { words: 'about 30 of 100 futures', plural: true }, '1 in 4'),
      slots.cmpSteadyLow(2049, true, null, { words: 'about 30 of 100 futures', plural: true }, '1 in 4', 'Guardrails'),
      slots.cmpSteadyLow(2049, true, null, { words: 'about 30 of 100 futures', plural: true }, '1 in 4', 'Guardrails', slots.styledRunOutsWhole('Guardrails', { kind: 'about', n: 9 }, { kind: 'about', n: 30 })),
    ].join(' '),
    cmpBothRanOut: everyMarket((market) => slots.cmpBothRanOut('New what-if', 'your plan', 'Sam’s age 83', '2044, Alex’s age 85 on the chart', market)),
    cmpAtRetirement: everyMarket((market) => slots.cmpAtRetirement('New what-if', '80,000', 'more', 'your plan', market)),
    cmpAtRetirementSame: everyMarket((market) => slots.cmpAtRetirementSame('1,200,000', market)),
    analysisStyleOnly: everyMarket((market) => [
      ...(
        [
          { kind: 'both' },
          { kind: 'one', rule: 'Guardrails', side: 'New what-if' },
          { kind: 'unread', rule: 'Floor and Ceiling', side: 'Your plan' },
          { kind: 'pending' },
          { kind: 'unshown' },
        ] as const
      ).map((w) => slots.analysisStyleOnly('New what-if', 'your plan', w)),
      slots.analysisStyleOnly('New what-if', 'your plan', { kind: 'both' }, { kind: 'today', fig: '1,118,400' }),
      slots.analysisStyleOnly('New what-if', 'your plan', { kind: 'both' }, { kind: 'today', fig: '1,118,400', aged: 2026 }),
      slots.analysisStyleOnly('New what-if', 'your plan', { kind: 'one', rule: 'Guardrails', side: 'New what-if' }, { kind: 'begin', fig: '1,200,000', market }),
      slots.analysisStyleOnly('New what-if', 'your plan', { kind: 'both' }, { kind: 'gone', year: 2029, market }),
      slots.analysisStyleOnly('New what-if', 'your plan', { kind: 'unshown' }, { kind: 'charts', track: 'floor' }),
    ].join(' ')),
    cmpAtRetirementOne: everyMarket((market) => slots.cmpAtRetirementOne('Your plan', '1,200,000', market)),
    cmpAtRetirementGone: everyMarket((market) => slots.cmpAtRetirementGone('New what-if', 2029, market)),
    cmpTodayOne: [slots.cmpTodayOne('Your plan', '1,118,400'), slots.cmpTodayOne('Your plan', '1,118,400', 2026)].join(' '),
    cmpTodaySame: [slots.cmpTodaySame('1,118,400'), slots.cmpTodaySame('1,118,400', 2026)].join(' '),
    cmpStartNote: slots.cmpStartNote(2026),
    cmpTodayMore: [slots.cmpTodayMore('New what-if', '20,000', 'more', 'your plan'), slots.cmpTodayMore('New what-if', '20,000', 'more', 'your plan', 2026)].join(' '),
    cmpEnteredFigure: slots.cmpEnteredFigure('1,118,400'),
    cmpEnteredPoint: slots.cmpEnteredPoint('Your plan, 2026 (ages 66 and 65)', '1,118,400'),
    cmpBarWordPoint: slots.cmpBarWordPoint('New what-if', 'Money ran out in 2029'),
    cmpBarName: slots.cmpBarName('New what-if', 2031, 'ages 63 and 66'),
    rdIncomeSourcesOf: slots.rdIncomeSourcesOf('your plan'),
    rdRateOf: slots.rdRateOf('new what-if'),
    rdSpendingOf: slots.rdSpendingOf('your plan'),
    rdShare: everyMarket((market) => slots.rdShare('44', 2031, 2058, market)),
    rdNotKeptNote: slots.rdNotKeptNote('44'),
    rdNotKeptShortNote: slots.rdNotKeptShortNote('44'),
    rdLeftOverNote: slots.rdLeftOverNote('44'),
    rdLeftOverShortNote: slots.rdLeftOverShortNote('44'),
    rdShareNone: everyMarket((market) => slots.rdShareNone(market)),
    rdShareNoneShared: everyMarket((market) => slots.rdShareNoneShared(market)),
    rdBeforeWindow: [slots.rdBeforeWindow(2031, true), slots.rdBeforeWindow(2031, false)].join(' '),
    rdShortNone: everyMarket((market) => [slots.rdShortNone(market), slots.rdShortNone(market, 'full'), slots.rdShortNone(market, 'floor'), slots.rdShortNone(market, null, 'new what-if'), slots.rdShortNone(market, 'full', 'new what-if')].join(' ')),
    rdShortRanOut: everyMarket((market) => [slots.rdShortRanOut(2049, 'ages 89 and 87', market), slots.rdShortRanOut(2058, 'Alex’s age 90', market, { ages: 'Alex’s age 91', year: 2059 }), slots.rdShortRanOut(2049, 'ages 89 and 87', market, null, 'full'), slots.rdShortRanOut(2049, 'ages 89 and 87', market, null, 'floor')].join(' ')),
    rdRate: everyMarket((market) => [slots.rdRate('4.1', 2031, '6.3', 2050, market), slots.rdRate('8.0', 2026, '8.0', 2026, market)].join(' ')),
    rdSpending: everyMarket((market) => [slots.rdSpending('2,400,000', 2031, 2058, market), slots.rdSpending('80,000', 2035, 2035, market)].join(' ')),
    rdIncomeComparison: everyMarket((market) => slots.rdIncomeComparison('new what-if', '44', 'your plan', '30', 2031, 2058, market)),
    rdSpendingComparison: everyMarket((market) => [slots.rdSpendingComparison('New what-if', '60,000', 'less', 'your plan', 2031, 2058, market), slots.rdSpendingComparison('New what-if', '0', 'same', 'your plan', 2031, 2058, market)].join(' ')),
    rdWindowNote: [slots.rdWindowNote(2033, 2058), slots.rdWindowNote(2035, 2035)].join(' '),
    rdSlicePoint: slots.rdSlicePoint('Social Security', '30'),
    // Gap 9's U8, the two rule charts (every branch of a slot with branches, joined).
    rdGuardrailsOf: slots.rdGuardrailsOf('your plan'),
    rdFloorCeilingOf: slots.rdFloorCeilingOf('Spend less'),
    rdRuleCutLine: [slots.rdRuleCutLine('120'), slots.rdRuleCutLine('112.5')].join(' '),
    rdRuleRaiseLine: [slots.rdRuleRaiseLine('80'), slots.rdRuleRaiseLine('82.5')].join(' '),
    rdRuleLineEnds: [slots.rdRuleLineEnds('cut', { endsAfter: 2037 }, 80), slots.rdRuleLineEnds('raise', { endsAfter: 2037 }, 80), slots.rdRuleLineEnds('cut', { endsAfter: 2040 }, 80, true), slots.rdRuleLineEnds('cut', { startsIn: 2036, endsAfter: 2039 }, 80, true), slots.rdRuleLineEnds('raise', { startsIn: 2036 }, 80, true), slots.rdRuleLineEnds('cut', { gaps: [{ stopsAfter: 2029, comesBack: 2040 }] }, 80, true), slots.rdRuleLineEnds('cut', { startsIn: 2028, gaps: [{ stopsAfter: 2029, comesBack: 2040 }], endsAfter: 2041 }, 80, true)].join(' '),
    rdRuleLineNone: [slots.rdRuleLineNone('cut', 80), slots.rdRuleLineNone('raise', 75)].join(' '),
    rdRuleTypedStart: [
      slots.rdRuleTypedStart('4.0', 2033, 'your plan', '5.1', '127', 'cut'),
      slots.rdRuleTypedStart('4.0', 2033, 'your plan', '4.4', '110', 'between'),
      slots.rdRuleTypedStart('5.1', 2033, 'this what-if', '5.1', '100', 'between'),
      slots.rdRuleTypedStart('5.0', 2026, 'your plan', '4.2', '84', 'between'),
      slots.rdRuleTypedStart('6.0', 2036, 'your plan', '3.4', '57', 'raise'),
      slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between'),
      slots.rdRuleTypedStart('4.0', 2033, 'your plan', '5.1', '127', 'cut', ['purchase', 'homeSale', 'loanPayoff']),
      slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['purchase']),
      slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['homeSale']),
      slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['loanPayoff']),
      slots.rdRuleTypedStart('5.0', 2026, 'your plan', null, '100', 'between', ['purchase', 'homeSale', 'loanPayoff']),
    ].join(' '),
    rdRuleBarDoesntShow: [slots.rdRuleBarDoesntShow('100', null), slots.rdRuleBarDoesntShow('84', 2043)].join(' '),
    rdRuleStartYear: [
      slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'style' }),
      slots.rdRuleStartYear({ year: 2034 }, 'Floor and Ceiling', false, { kind: 'style' }),
      slots.rdRuleStartYear({ year: 2036 }, 'Guardrails', true, { kind: 'last' }),
      slots.rdRuleStartYear({ year: 2036 }, 'Floor and Ceiling', false, { kind: 'last' }),
      slots.rdRuleStartYear({ year: 2035 }, 'Guardrails', true, { kind: 'entered', track: 'full', why: 'unread' }),
      slots.rdRuleStartYear({ year: 2033 }, 'Floor and Ceiling', false, { kind: 'entered', track: 'floor', why: 'unread' }),
      slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'entered', track: 'floor', why: 'essentials' }),
      slots.rdRuleStartYear({ year: 2033 }, 'Floor and Ceiling', false, { kind: 'entered', track: 'floor', why: 'essentials' }),
      slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'style' }, { kind: 'after', dropYear: 1973, dropLandsOn: [2031, 2032] }),
      slots.rdRuleStartYear({ year: 2033 }, 'Floor and Ceiling', false, { kind: 'style' }, { kind: 'first', dropYear: 1973, meets: 1973 }),
      slots.rdRuleStartYear({ year: 2034 }, 'Guardrails', true, { kind: 'style' }, { kind: 'second', dropYear: 1973, meets: 1974 }),
      slots.rdRuleStartYear({ year: 2030 }, 'Guardrails', true, { kind: 'last' }, { kind: 'before', dropYear: 1973, meets: 1970, dropLandsOn: [2033, 2034] }),
      slots.rdRuleStartYear({ year: 2058 }, 'Floor and Ceiling', false, { kind: 'entered', track: 'full', why: 'unread' }, { kind: 'past', years: 30, windowEndsIn: 2055 }),
      slots.rdRuleStartYear({ year: 2033 }, 'Guardrails', true, { kind: 'entered', track: 'floor', why: 'essentials' }, { kind: 'after', dropYear: 1973, dropLandsOn: [2031, 2032] }),
      slots.rdRuleStartYear({ year: 2031 }, 'Guardrails', true, { kind: 'typed' }, null, 2032),
      slots.rdRuleStartYear(TWO_STOPS, 'Floor and Ceiling', false, { kind: 'typed' }),
      slots.rdRuleStartYear({ year: 2031, passed: true }, 'Guardrails', true, { kind: 'typed' }),
      slots.rdRuleStartYear({ ...TWO_STOPS, passed: true }, 'Guardrails', true, { kind: 'typed' }, null, 2035),
    ].join(' '),
    rdRuleStopSavings: [slots.rdRuleStopSavings({ year: 2034 }, '750,000', '1,370,000', 2035), slots.rdRuleStopSavings({ year: 2035 }, '750,000', '1,370,000'), slots.rdRuleStopSavings({ year: 2033, last: { who: 'Sam', mid: 'Sam', year: 2036 } }, '750,000', '1,370,000')].join(' '),
    rdRuleStopSavingsCheck: slots.rdRuleStopSavingsCheck('Guardrails', 'your plan', 2035),
    rdRuleBudgetLineEnds: [slots.rdRuleBudgetLineEnds(['Mortgage & taxes'], 2034, '41,600'), slots.rdRuleBudgetLineEnds(['Mortgage & taxes', 'Utilities'], 2034, '36,800'), slots.rdRuleBudgetLineEnds(['Mortgage & taxes'], 2046, '41,600', true)].join(' '),
    rdRuleFloorCeilingSteady: [slots.rdRuleFloorCeilingSteady(false, true), slots.rdRuleFloorCeilingSteady(true, true), slots.rdRuleFloorCeilingSteady(false, false)].join(' '),
    rdRuleOddsPointer: slots.rdRuleOddsPointer('this what-if'),
    rdRuleTriggerPart: [slots.rdRuleTriggerPart('80'), slots.rdRuleTriggerPart('75')].join(' '),
    rdRuleHeldWhy: [
      slots.rdRuleHeldWhy('cut', [2036, 2037, 2038, 2039], ['watched-covered', 'landing-covered'], undefined, true, 'your essentials'),
      slots.rdRuleHeldWhy('cut', [2042], ['cut-size-zero', 'landing-covered', 'essentials'], undefined, false, 'your essentials'),
      slots.rdRuleHeldWhy('skip', [2029], ['landing-covered'], undefined, true, 'your essentials'),
      slots.rdRuleHeldWhy('skip', [2041], ['no-price-rise'], undefined, true, 'the part of your spending that can’t be cut'),
      slots.rdRuleHeldWhy('skip', [2037, 2041], ['last-year'], undefined, true, 'your essentials'),
      slots.rdRuleHeldWhy('cut', [2050], ['no-living-next-year'], undefined, true, 'your essentials'),
      slots.rdRuleHeldWhy('cut', [2044], [], 'skip-instead', true, 'your essentials'),
      slots.rdRuleHeldWhy('skip', [2044], [], 'cut-instead', true, 'your essentials'),
      slots.rdRuleHeldWhy('cut', [2045], [], 'under-a-cent', true, 'your essentials'),
    ].join(' '),
    rdRuleShortNone: [
      slots.rdRuleShortNone('Guardrails', true),
      slots.rdRuleShortNone('Floor and Ceiling', false),
      slots.rdRuleShortNone('Guardrails', false, { fig: '120,000', year: 2049 }),
      slots.rdRuleShortNone('Guardrails', false, { fig: '9,300', year: 2049, thin: '38,000' }),
    ].join(' '),
    rdRuleAsEnteredRanOut: slots.rdRuleAsEnteredRanOut(2044),
    rdRuleAsEnteredRanOutAfter: [slots.rdRuleAsEnteredRanOutAfter(2044, 2041, 'Guardrails'), slots.rdRuleAsEnteredRanOutAfter(2042, 2041, 'Floor and Ceiling'), slots.rdRuleAsEnteredRanOutAfter(2041, 2041, 'Guardrails')].join(' '),
    rdRuleFloorCeilingAfterRanOut: [slots.rdRuleFloorCeilingAfterRanOut(2044, null), slots.rdRuleFloorCeilingAfterRanOut(2044, 2051)].join(' '),
    rdRuleAsEnteredLasts: [slots.rdRuleAsEnteredLasts(null), slots.rdRuleAsEnteredLasts({ fig: '480,000', dir: 'more' }), slots.rdRuleAsEnteredLasts({ fig: '20,000', dir: 'less' })].join(' '),
    rdRuleAsEnteredLastsRuleOut: [slots.rdRuleAsEnteredLastsRuleOut('Guardrails', true), slots.rdRuleAsEnteredLastsRuleOut('Floor and Ceiling', false)].join(' '),
    rdRuleCareStep: slots.rdRuleCareStep(2047),
    rdRuleSurvivorStep: [slots.rdRuleSurvivorStep(2043, 'your plan', '51,500'), slots.rdRuleSurvivorStep(2046, 'this what-if', '58,500'), slots.rdRuleSurvivorStep(2043, 'your plan', '53,700', { fig: { kind: 'about', fig: '18,000' }, by: 'dashed' }), slots.rdRuleSurvivorStep(2046, 'this what-if', '51,500', { fig: { kind: 'nothing' }, by: 'dashed' }), slots.rdRuleSurvivorStep(2043, 'your plan', '51,500', { fig: { kind: 'about', fig: '12,000' }, by: { rule: 'Guardrails' } })].join(' '),
    rdRuleRestart: [slots.rdRuleRestart(2043, true), slots.rdRuleRestart(2043, false)].join(' '),
    rdRuleSteadyNeverActs: [slots.rdRuleSteadyNeverActs('your plan', 'Guardrails', true), slots.rdRuleSteadyNeverActs('this what-if', 'Guardrails', false)].join(' '),
    rdRuleRoughLead: [slots.rdRuleRoughLead('Guardrails'), slots.rdRuleRoughLead('Floor and Ceiling')].join(' '),
    rdRuleSteadySame: [slots.rdRuleSteadySame('Guardrails', '1,370,000', 2026, 2049), slots.rdRuleSteadySame('Guardrails', '60,000', 2026, 2026)].join(' '),
    rdRuleSteadyOut: [slots.rdRuleSteadyOut('Guardrails', null), slots.rdRuleSteadyOut('Guardrails', { year: 2043, ages: 'ages 85 and 83', runsTo: null }), slots.rdRuleSteadyOut('Guardrails', { year: 2043, ages: 'ages 85 and 83', runsTo: { ages: 'Alex’s age 91', year: 2049 } })].join(' '),
    rdRuleFired: [slots.rdRuleFired('cut', true, [2034, 2035], '10'), slots.rdRuleFired('raise', false, [2050]), slots.rdRuleFired('cut', true, [2034, 2037], '10', [{ next: 'ran-out', years: [2037] }]), slots.rdRuleFired('raise', false, [2034, 2037], '', [{ next: 'ran-out', years: [2037] }]), slots.rdRuleFired('raise', false, [2037], '', [{ next: 'ran-out', years: [2037] }]), slots.rdRuleFired('skip', false, [2026, 2029, 2033, 2034, 2035, 2036]), slots.rdRuleFired('skip', true, [2026]), slots.rdRuleFired('skip', false, [2026, 2029, 2037, 2041, 2043, 2046], '', [{ next: 'raise', years: [2026] }, { next: 'cut', years: [2037] }, { next: 'ran-out', years: [2041] }, { next: 'entered', years: [2043] }, { next: 'part', years: [2046] }])].join(' '),
    rdRuleOnTop: [slots.rdRuleOnTop(false), slots.rdRuleOnTop(true)].join(' '),
    rdRuleAtEssentials: [slots.rdRuleAtEssentials([2038, 2039, 2040, 2041, 2042], 'your essentials', '38,000', '41,600'), slots.rdRuleAtEssentials([2039], 'the part of your spending that can’t be cut', '35,100', '35,100')].join(' '),
    rdRuleHeld: [slots.rdRuleHeld('cut', [2036, 2037, 2038, 2039]), slots.rdRuleHeld('raise', [2050]), slots.rdRuleHeld('skip', [2037, 2041])].join(' '),
    rdRuleBlocked: [
      slots.rdRuleBlocked([{ year: 2047, pct: '5.1', value: 0.051 }], '4.6', 'four fifths', { kind: 'start', pct: '5.5', year: 2035, self: 'your plan' }),
      slots.rdRuleBlocked([{ year: 2047, pct: '6.2', value: 0.062 }], '4.4', 'four fifths', { kind: 'start', pct: '5.5', year: 2035, self: 'your plan', without: ['purchase', 'homeSale', 'loanPayoff'] }),
      slots.rdRuleBlocked(
        [2047, 2048, 2049, 2050].map((year, i) => ({ year, pct: (5 + i / 10).toFixed(1), value: 0.05 + i / 1000 })),
        '4.6',
        'four fifths',
        { kind: 'restart', pct: '5.8', year: 2046, self: 'this what-if' },
      ),
      slots.rdRuleBlocked([{ year: 2030, pct: '4.1', value: 0.041 }], '4.0', '75%', { kind: 'typed', pct: '5.0' }),
      slots.rdRuleBlocked([{ year: 2030, pct: '3.5', value: 0.035 }], '3.2', 'four fifths', { kind: 'start', pct: '4', year: 2026, self: 'this what-if', beforeFall: true }),
    ].join(' '),
    rdRuleStarts: slots.rdRuleStarts(2033),
    rdRuleNoRails: (['ran-out-as-entered', 'no-entered-dollars', 'no-steady-savings', 'no-reading'] as const).map((c) => slots.rdRuleNoRails(c, [2044, 2045])).concat(slots.rdRuleNoRails('no-reading', [2044, 2045], true)).join(' '),
    rdRuleTotal: [
      slots.rdRuleTotal('Guardrails', '1,184,000', 2026, 2049, '1,385,000'),
      slots.rdRuleTotal('Guardrails', '60,000', 2026, 2026, '60,000'),
      slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: false, planNothing: null, medicalBlank: false, facts: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null }, last: { rule: { kind: 'about', fig: '12,000' }, entered: { fig: '74,000', self: 'this what-if', alone: false } } }),
      slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: true, planNothing: null, medicalBlank: true, facts: { low: { kind: 'nothing' }, none: true, noneFrom: null }, last: { rule: { kind: 'about', fig: '12,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } } }),
      slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: false, planNothing: null, medicalBlank: false, facts: { low: null, none: true, noneFrom: 2049 }, last: { rule: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } } }),
      slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'nothing' }, outNothing: true, planNothing: null, medicalBlank: true, facts: { low: null, none: true, noneFrom: 2043 }, last: { rule: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } } }),
      slots.rdRuleTotal('Floor and Ceiling', '60,000', 2026, 2026, '60,000', { from: 2027, through: 2027, fig: '51,500', ruleFig: { kind: 'about', fig: '14,800' }, outNothing: false, planNothing: null, medicalBlank: false, facts: { low: null, none: false, noneFrom: null } }),
      slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2048, '1,010,000', { from: 2049, through: 2049, fig: '52,000', ruleFig: { kind: 'nothing' }, outNothing: true, planNothing: null, medicalBlank: true, facts: { low: null, none: true, noneFrom: 2049 }, oneOfYou: 'your plan' }),
      slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2042, '1,010,000', { from: 2043, through: 2049, fig: '360,500', ruleFig: { kind: 'about', fig: '86,220' }, outNothing: false, planNothing: { years: [2046, 2047, 2048, 2049], self: 'your plan' }, medicalBlank: false, facts: { low: null, none: true, noneFrom: null }, last: { rule: { kind: 'nothing' }, entered: { fig: '0', self: 'your plan', alone: true } } }),
      slots.rdRuleTotal('Guardrails', '1,310,000', 2026, 2048, '1,010,000', { from: 2049, through: 2049, fig: '0', ruleFig: { kind: 'nothing' }, outNothing: true, planNothing: { years: [2049], self: 'this what-if' }, medicalBlank: false, facts: { low: null, none: false, noneFrom: null }, oneOfYou: 'this what-if' }),
    ].join(' '),
    rdRuleInAll: [slots.rdRuleInAll('Guardrails', 2026, 2049, '1,394,000', '1,374,000', 2043, { kind: 'about', fig: '162,000' }), slots.rdRuleInAll('Floor and Ceiling', 2026, 2049, '1,394,000', '1,374,000', 2049, { kind: 'under' })].join(' '),
    rdRuleTotalBothOut: [
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'about', fig: '12,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: true, planNothing: null, rule: { low: { kind: 'under' }, none: false, noneFrom: null }, entered: { low: { kind: 'under' }, none: false, noneFrom: null } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'about', fig: '34,000' }, entered: { fig: '74,000', self: 'this what-if', alone: false } }, true, { medicalBlank: false, planNothing: null, rule: { low: { kind: 'about', fig: '1,400' }, none: false, noneFrom: null }, entered: { low: { kind: 'nothing' }, none: true, noneFrom: null } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'about', fig: '34,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, false, { medicalBlank: false, planNothing: null, rule: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null }, entered: { low: null, none: false, noneFrom: null } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'about', fig: '34,000' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, false, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2047 }, entered: { low: null, none: false, noneFrom: null } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'about', fig: '12,000' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: null, rule: { low: { kind: 'nothing' }, none: true, noneFrom: null }, entered: { low: null, none: true, noneFrom: 2049 } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'nothing' }, { kind: 'nothing' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: true, planNothing: null, rule: { low: null, none: true, noneFrom: 2042 }, entered: { low: null, none: true, noneFrom: 2042 } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2049 }, entered: { low: null, none: true, noneFrom: 2049 } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2044 }, entered: { low: null, none: true, noneFrom: 2041 } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '74,000', self: 'this what-if', alone: false } }, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2049 }, entered: { low: null, none: true, noneFrom: 2045 } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2049, { kind: 'about', fig: '13,000' }, { kind: 'about', fig: '12,000' }, null, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: false, noneFrom: null }, entered: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2049, { kind: 'about', fig: '13,000' }, { kind: 'about', fig: '12,000' }, null, false, { medicalBlank: false, planNothing: null, rule: { low: null, none: false, noneFrom: null }, entered: { low: null, none: false, noneFrom: null } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2049, { kind: 'nothing' }, { kind: 'nothing' }, null, true, { medicalBlank: false, planNothing: null, rule: { low: null, none: true, noneFrom: 2049 }, entered: { low: null, none: true, noneFrom: 2049 } }),
      slots.rdRuleTotalBothOut('Guardrails', 2026, 2049, '1,159,000', '1,142,000', 2042, { kind: 'about', fig: '130,000' }, { kind: 'about', fig: '189,000' }, { rule: { kind: 'nothing' }, enteredPaid: { kind: 'nothing' }, entered: { fig: '0', self: 'your plan', alone: true } }, true, { medicalBlank: false, planNothing: { years: [2047, 2048, 2049], self: 'your plan' }, rule: { low: null, none: true, noneFrom: null }, entered: { low: null, none: false, noneFrom: null } }),
    ].join(' '),
    rdRuleTotalEnteredOut: [
      slots.rdRuleTotalEnteredOut('Guardrails', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'nothing' }, entered: { fig: '0', self: 'your plan', alone: true }, facts: { low: null, none: true, noneFrom: null }, planNothing: { years: [2048, 2049], self: 'your plan' } }, false),
      slots.rdRuleTotalEnteredOut('Guardrails', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'about', fig: '12,000' }, entered: { fig: '51,500', self: 'your plan', alone: true }, facts: { low: { kind: 'about', fig: '9,000' }, none: false, noneFrom: null }, planNothing: null }, false),
      slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'about', fig: '12,000' }, entered: { fig: '74,000', self: 'this what-if', alone: false }, facts: { low: null, none: false, noneFrom: null }, planNothing: null }, true),
      slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true }, facts: { low: null, none: true, noneFrom: 2048 }, planNothing: null }, true),
      slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2044, { paid: { kind: 'nothing' }, entered: { fig: '51,500', self: 'your plan', alone: true }, facts: { low: null, none: true, noneFrom: 2049 }, planNothing: null }, false),
      slots.rdRuleTotalEnteredOut('Floor and Ceiling', '1,117,000', 2026, 2049, '1,142,000', 2049, null, false),
      slots.rdRuleTotalEnteredOut('Guardrails', '60,000', 2026, 2026, '58,000', 2026, null, true),
    ].join(' '),
    rdRuleOneTimeApart: [slots.rdRuleOneTimeApart('Guardrails', 'your plan', { side: 'entered', ranOutIn: 2043, years: null }, []), slots.rdRuleOneTimeApart('Floor and Ceiling', 'this what-if', { side: 'rule', ranOutIn: 2044, years: [2044, 2046] }, [2048]), slots.rdRuleOneTimeApart('Guardrails', 'your plan', null, [2046, 2048])].join(' '),
    rdRuleCounts: [slots.rdRuleCounts(2, 0, 1), slots.rdRuleCounts(0, 3, 6), slots.rdRuleCounts(1, 0, null)].join(' '),
    rdRuleRanOut: [slots.rdRuleRanOut(2052, 'ages 91 and 89', false, 'Guardrails'), slots.rdRuleRanOut(2043, 'ages 85 and 83', true, 'Guardrails', { ages: 'Alex’s age 91', year: 2049 })].join(' '),
    rdRuleLimitsRanOut: [slots.rdRuleLimitsRanOut(2052, 'ages 91 and 89', false, 'Floor and Ceiling'), slots.rdRuleLimitsRanOut(2047, 'Sam’s age 86', true, 'Floor and Ceiling', { ages: 'Sam’s age 91', year: 2052 })].join(' '),
    rdRuleAt: [slots.rdRuleAt('Alex’s age', 75, 2037), slots.rdRuleAt('Year', 2037, 2037)].join(' '),
    rdRuleBarPoint: slots.rdRuleBarPoint(slots.rdRuleAt('Alex’s age', 75, 2037), '134', 'Guardrails', '47,290', '59,600'),
    rdRuleBlankPoint: slots.rdRuleBlankPoint(slots.rdRuleAt('Year', 2043, 2043), slots.rdRuleRestart(2043, true)),
    rdRuleMarkPoint: [...(['cut', 'raise', 'skip'] as const).map((k) => slots.rdRuleMarkPoint(slots.rdRuleAt('Year', 2034, 2034), k)), ...(['raise', 'cut', 'entered', 'part', 'ran-out'] as const).map((next) => slots.rdRuleMarkPoint(slots.rdRuleAt('Year', 2034, 2034), 'skip', next)), ...(['cut', 'raise'] as const).map((k) => slots.rdRuleMarkPoint(slots.rdRuleAt('Year', 2034, 2034), k, 'ran-out'))].join(' '),
    rdRuleSpendPoint: [slots.rdRuleSpendPoint(slots.rdRuleAt('Year', 2035, 2035), 'Guardrails', '47,290', '59,600'), slots.rdRuleSpendPoint(slots.rdRuleAt('Year', 2035, 2035), 'Guardrails', '47,290', '59,600', { year: 2035, same: true }), slots.rdRuleSpendPoint(slots.rdRuleAt('Year', 2035, 2035), 'Guardrails', '47,290', '59,600', { year: 2031, same: false })].join(' '),
    rdRuleEnteredOutNote: [slots.rdRuleEnteredOutNote(2044, false, null), slots.rdRuleEnteredOutNote(2049, true, { kept: true }), slots.rdRuleEnteredOutNote(2044, false, { kept: false }), slots.rdRuleEnteredOutNote(2044, false, { kept: true, until: { rule: 'Floor and Ceiling', year: 2049 } }), slots.rdRuleEnteredOutNote(2044, false, { kept: false, until: { rule: 'Floor and Ceiling', year: 2049 } })].join(' '),
    rdRuleRanOutPoint: [
      slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '46,922' }, '48,622', { fig: { kind: 'about', fig: '51,500' }, out: null }),
      slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Floor and Ceiling', { kind: 'nothing' }, '48,622', { fig: { kind: 'nothing' }, out: { year: 2043, same: true } }),
      slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '48,622' }, '48,622', { fig: { kind: 'under' }, out: { year: 2040, same: false } }),
      slots.rdRuleRanOutPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'nothing' }, '0', null),
    ].join(' '),
    rdRuleLaterPoint: [
      slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '12,000' }, { fig: { kind: 'about', fig: '51,500' }, out: null }),
      slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Floor and Ceiling', { kind: 'under' }, { fig: { kind: 'about', fig: '18,000' }, out: { year: 2043, same: true } }),
      slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'nothing' }, { fig: { kind: 'nothing' }, out: { year: 2040, same: false } }),
      slots.rdRuleLaterPoint(slots.rdRuleAt('Year', 2043, 2043), 'Guardrails', { kind: 'about', fig: '12,000' }, null),
    ].join(' '),
    rdRuleEnteredOutPoint: slots.rdRuleEnteredOutPoint(slots.rdRuleAt('Year', 2044, 2044)),
    rdRuleLimitPoint: [slots.rdRuleLimitPoint(slots.rdRuleAt('Year', 2031, 2031), '66,300', '78,000', '66,300', '93,600'), slots.rdRuleLimitPoint(slots.rdRuleAt('Year', 2031, 2031), '66,300', '78,000', '66,300', '93,600', { year: 2031, same: true })].join(' '),
    rdRuleLowerLimit: slots.rdRuleLowerLimit('85'),
    rdRuleUpperLimit: slots.rdRuleUpperLimit('120'),
    rdRuleAtLimit: [slots.rdRuleAtLimit('lower', [2031, 2032, 2034, 2035, 2036]), slots.rdRuleAtLimit('upper', [2027]), slots.rdRuleAtLimit('lower', [2031, 2032], { low: '49,725', high: '66,300' }), slots.rdRuleAtLimit('lower', [2031], { low: '66,300', high: '66,300' })].join(' '),
    rdRuleEssentialsKept: [slots.rdRuleEssentialsKept([2040], 'your essentials', '41,600', '41,600'), slots.rdRuleEssentialsKept([2040, 2041], 'the part of your spending that can’t be cut', '26,400', '29,100', true)].join(' '),
    savThisYearOf: [slots.savThisYearOf('Your plan'), slots.savThisYearOf('Your plan', 2026)].join(' '),
    savNoDepositsIn: [slots.savNoDepositsIn(2026), slots.savNoDepositsIn(2026, true)].join(' '),
    savRetiredNoteIn: slots.savRetiredNoteIn(2026),
    savPerYearOf: slots.savPerYearOf('Your plan'),
    savShareOf: slots.savShareOf('New what-if'),
    savLeftOverOf: slots.savLeftOverOf('Your plan'),
    savIncomeSaved: [slots.savIncomeSaved('52,516'), slots.savIncomeSaved('52,516', 2026)].join(' '),
    savThisYear: slots.savThisYear('31,000', 2026),
    savOwnShare: slots.savOwnShare('24,000', '12', '$200,000'),
    savPerYear: everyMarket((market) => slots.savPerYear('150,000', 2026, 2030, market)),
    savShare: everyMarket((market) => slots.savShare('12', 2026, 2030, market)),
    savLeftOver: everyMarket((market) => [slots.savLeftOver('40,000', 2026, 2030, market), slots.savLeftOver('9,000', 2026, 2030, market)].join(' ')),
    cashFlowsLoanNumbered: slots.cashFlowsLoanNumbered('Mortgage', 2),
    cashFlowsPairedRunOutSpending: slots.cashFlowsPairedRunOutSpending(2041, 'Your plan', false),
    afterRunOutHsaNote: slots.afterRunOutHsaNote('12,000'),
    afterRunOutSurcharge: slots.afterRunOutSurcharge(2028),
    cashFlowsPairedYearNote: slots.cashFlowsPairedYearNote(2041, 'Your plan', copy.cashFlowsBillsUnpaid),
    cashFlowsCareShortage: slots.cashFlowsCareShortage('116,900'),
    rdCareShortage: slots.rdCareShortage([2041, 2042, 2043, 2047], { fig: '120,000', year: 2043 }),
    rdCareShortagePart: slots.rdCareShortagePart('~$120,000'),
    rdCareShortageEach: [slots.rdCareShortageEach([2041, 2042, 2043, 2047], { fig: '120,000', year: 2043 }), slots.rdCareShortageEach([2041], { fig: '120,000', year: 2041 })].join(' '),
    rdShortDrawnEach: everyMarket((market) => slots.rdShortDrawnEach(2048, 'Sam’s age 87', market, { fig: '31,000', year: 2050 })),
    rdSpendNoteOtherCoverEach: [true, false].map((l) => slots.rdSpendNoteOtherCoverEach(l, l)).join(' '),
    rdRanOutNoneShown: [slots.rdRanOutNoneShown({ name: 'your plan', year: 2026 }, 'rough', { ages: 'Alex’s age 92', year: 2046 }), slots.rdRanOutNoneShown({ name: 'your plan', year: 2026 }, 'strong', null, 'full')].join(' '),
    rdNoneShortDrawn: everyMarket((market) => slots.rdNoneShortDrawn(2048, 'Sam’s age 87', market)),
    rdShortDrawn: everyMarket((market) => slots.rdShortDrawn(2048, 'Sam’s age 87', market, { fig: '31,000', year: 2050 })),
    savGrowthOf: slots.savGrowthOf('Your plan'),
    savMarketUp: everyMarket((market) => slots.savMarketUp('240,000', 2026, 2030, market)),
    savMarketDown: everyMarket((market) => slots.savMarketDown('90,000', 2026, 2030, market)),
    savMarketEven: everyMarket((market) => slots.savMarketEven(2026, 2030, market)),
    savMarketGoodAndLosing: slots.savMarketGoodAndLosing('57,000', '95,000'),
    savMoneyAdded: [slots.savMoneyAdded('150,000', false), slots.savMoneyAdded('15,000', true)].join(' '),
    savMoneyInAndOut: slots.savMoneyInAndOut('9,000', '52,000'),
    savMoneyOut: [slots.savMoneyOut('52,000', false), slots.savMoneyOut('17,000', true)].join(' '),
    savAddedNote: [slots.savAddedNote({ deposits: true, leftOver: false, oneTime: false }), slots.savAddedNote({ deposits: true, leftOver: true, oneTime: true })].join(' '),
    savNoGrowthYears: everyMarket((market) => slots.savNoGrowthYears(2026, 2030, market)),
    savShortDrawn: everyMarket((market) => slots.savShortDrawn('9,000', 2026, 2030, market)),
    savEven: everyMarket((market) => slots.savEven(2026, 2030, market)),
    savLeftOverKept: [slots.savLeftOverKept('your plan', '12,000'), slots.savLeftOverKept('new what-if', '120,000')].join(' '),
    savLeftOverAllKept: slots.savLeftOverAllKept('new what-if'),
    savLeftOverNoneKept: [slots.savLeftOverNoneKept('your plan'), slots.savLeftOverNoneKept('new what-if')].join(' '),
    savNoDepositsYears: everyMarket((market) => slots.savNoDepositsYears(2026, 2029, market)),
    savNoOwnDeposits: everyMarket((market) => slots.savNoOwnDeposits(2026, 2029, market)),
    savNoWorkingYears: everyMarket((market) => slots.savNoWorkingYears(market)),
    // Act 6 · RC8, Tax → Tax Strategies.
    taxStratHeroLeaveMore: slots.taxStratHeroLeaveMore('128,000'),
    taxStratHeroPayLessTax: slots.taxStratHeroPayLessTax('48,000'),
    taxStratHeroPayLessTaxUnpriced: slots.taxStratHeroPayLessTaxUnpriced('48,000'),
    taxStratCompared: slots.taxStratCompared(62),
    taxStratOthers: slots.taxStratOthers(59),
    taxStratOthersAbove: [slots.taxStratOthersAbove(1, 0), slots.taxStratOthersAbove(3, 56)].join(' '),
    recRunnerUpAheadHere: [slots.recRunnerUpAheadHere(true), slots.recRunnerUpAheadHere(false)].join(' '),
    recGradeNoteHingeNoConversionOtherOrderRanked: slots.recGradeNoteHingeNoConversionOtherOrderRanked(copy.leverPolicyProportional, copy.leverPolicyTaxableFirst),
    recGradeNoteHingeNoConversionOtherOrderUnscored: slots.recGradeNoteHingeNoConversionOtherOrderUnscored(copy.leverPolicyBracketFill, copy.leverPolicyPreTaxFirst),
    recGradeNoteHingeNoConversionRunnerUpOtherOrderRanked: slots.recGradeNoteHingeNoConversionRunnerUpOtherOrderRanked(copy.leverPolicyPreTaxFirst, copy.leverPolicyProportional),
    recGradeNoteHingeNoConversionRunnerUpOtherOrderUnscored: slots.recGradeNoteHingeNoConversionRunnerUpOtherOrderUnscored(copy.leverPolicyTaxableFirst, copy.leverPolicyCustom),
    taxStratRothRowOwn: slots.taxStratRothRowOwn('12,000'),
    taxStratRothRowStretches: slots.taxStratRothRowStretches(3),
    taxStratRothRowLine: slots.taxStratRothRowLine(copy.conversionLineBracket22),
    taxStratRanOut: [slots.taxStratRanOut(2051, null, false, true), slots.taxStratRanOut(null, 2049, true, false), slots.taxStratRanOut(2050, 2050, false, true), slots.taxStratRanOut(2046, 2041, false, true)].join(' '),
    taxStratDetailsRanOut: slots.taxStratDetailsRanOut(2051, false),
    taxStratValue: slots.taxStratValue('4,240,000'),
    taxStratRothRow: [slots.taxStratRothRow('21,000', 5), slots.taxStratRothRow('21,000', 5, 2032)].join(' '),
    taxStratRunnerUpAheadWorking: slots.taxStratRunnerUpAheadWorking(),
    taxStratHeroMoreFutures: [slots.taxStratHeroMoreFutures('pay-less-tax', '11,000'), slots.taxStratHeroMoreFutures('pay-less-tax', null), slots.taxStratHeroMoreFutures('leave-more', '12,000'), slots.taxStratHeroMoreFutures('leave-more', null), slots.taxStratHeroMoreFutures('pay-less-tax', '11,000', true), slots.taxStratHeroMoreFutures('leave-more', '12,000', true)].join(' '),
    recDeltaTypicalCost: [slots.recDeltaTypicalCost('pay-less-tax', '23,000'), slots.recDeltaTypicalCost('leave-more', '23,000')].join(' '),
    taxStratCounts: slots.taxStratCounts('13,609', '13,503', '16,000'),
    taxStratCountsWithout: slots.taxStratCountsWithout('Floor and Ceiling', slots.taxStratCounts('13,609', '13,503', '16,000')),
    taxStratHeroWithout: slots.taxStratHeroWithout('Floor and Ceiling', slots.taxStratHeroMoreFutures('pay-less-tax', '11,000')),
    taxStratStyledTitle: slots.taxStratStyledTitle('Floor and Ceiling'),
    taxStratStyledStop: [slots.taxStratStyledStop({ year: 2033 }, 'searched'), slots.taxStratStyledStop(TWO_STOPS, 'window-last'), slots.taxStratStyledStop(TWO_STOPS, 'typed')].join(' '),
    taxStratStyledUnread: slots.taxStratStyledUnread('Guardrails'),
    taxStratHigherCount: [slots.taxStratHigherCount('13,631', 'pay-less-tax', true), slots.taxStratHigherCount('13,631', 'leave-more', true), slots.taxStratHigherCount('13,631', 'leave-more', false)].join(' '),
    taxStratInMarket: slots.taxStratInMarket('Income tax', true),
    form1040Title: slots.form1040Title(2031),
    form1040NotAReturnEach: slots.form1040NotAReturnEach(2045),
    taxEstimateYear: slots.taxEstimateYear(2031),
    taxEstimateIncome: slots.taxEstimateIncome(2031, '$98,000'),
    taxYearAxisPast: [slots.taxYearAxisPast({ mid: 'Alex', you: false }, 2050, 85), slots.taxYearAxisPast({ mid: 'you', you: true }, 2050, 85)].join(' '),
    taxEstimateTopBracket: slots.taxEstimateTopBracket(2031, '22%'),
    taxEstimateNoBracket: slots.taxEstimateNoBracket(2031),
    taxEstimateGainTop: slots.taxEstimateGainTop('15%'),
    taxEstimateGainNone: slots.taxEstimateGainNone('0%'),
    taxEstimateNoRatePoint: slots.taxEstimateNoRatePoint('Alex’s age', 62),
    taxEstimateBand: slots.taxEstimateBand('$24,800', '$100,800'),
    taxEstimateBandOver: slots.taxEstimateBandOver('$768,700'),
    taxEstimateFilingJoint: slots.taxEstimateFilingJoint(2031),
    taxEstimateFilingSingle: slots.taxEstimateFilingSingle(2031),
    taxYearRunsOut: slots.taxYearRunsOut(2049),
    calibrationBracketEnd: slots.calibrationBracketEnd(22),
    calibrationMedicareEnd: slots.calibrationMedicareEnd(1),
    calibrationConvertsToLine: slots.calibrationConvertsToLine(2027, '43,000', copy.conversionLineBracket22),
    calibrationConverts: slots.calibrationConverts(2027, '40,000'),
    calibrationConvertsAllLeft: [slots.calibrationConvertsAllLeft(2030, '14,000', copy.conversionLineBracket22, false), slots.calibrationConvertsAllLeft(2032, '107,000', copy.conversionLineMedicare1, true)].join(' '),
    calibrationConvertsNothing: slots.calibrationConvertsNothing(2031),
    calibrationGainsTop: slots.calibrationGainsTop(15),
    calibrationGainsIncome: slots.calibrationGainsIncome(2027, '195,000'),
    calibrationPiecesYear: slots.calibrationPiecesYear(2027),
    calibrationPiecesRunsOut: slots.calibrationPiecesRunsOut(2049),
    calibrationGainsUnused: slots.calibrationGainsUnused('98,900'),
    calibrationIncomeBrackets: slots.calibrationIncomeBrackets(2027, '195,000'),
    calibrationIncomeMedicare: slots.calibrationIncomeMedicare(2027, '212,000', 2029),
    calibrationIncomeMarketplace: slots.calibrationIncomeMarketplace(2027, '86,000'),
    calibrationUnder: slots.calibrationUnder('12,000', copy.conversionLineBracket22, '206,700'),
    calibrationBracketUnused: slots.calibrationBracketUnused(10, '24,800'),
    calibrationAt: slots.calibrationAt(copy.conversionLineBracket22, '206,700'),
    calibrationAtMarketplace: (['estimate', 'forms', 'mixed'] as const).map((src) => slots.calibrationAtMarketplace(copy.conversionLineMarketplaceLimit, '84,600', 2026, '20,400', src, src === 'forms')).join(' '),
    calibrationUnderMarketplace: slots.calibrationUnderMarketplace('19,000', copy.conversionLineMarketplaceLimit, '84,600'),
    calibrationMarketplaceOffChart: [slots.calibrationMarketplaceOffChart('84,600', null), slots.calibrationMarketplaceOffChart('83,876', '500')].join(' '),
    calibrationMedicareOffChart: [
      slots.calibrationMedicareOffChart('600', null, copy.conversionLineMedicare1, '224,000', '232,000', 2028, true),
      slots.calibrationMedicareOffChart(null, null, copy.conversionLineMedicare2, '280,000', '290,000', 2028, false),
      slots.calibrationMedicareOffChart(null, '232,541', copy.conversionLineMedicare1, '224,000', '232,000', 2028, true),
    ].join(' '),
    calibrationOver: slots.calibrationOver('700', copy.conversionLineBracket12, '96,950'),
    calibrationOverMedicare: slots.calibrationOverMedicare('700', copy.conversionLineMedicare1, '218,000', 2029),
    calibrationUnderMedicare: slots.calibrationUnderMedicare('6,000', copy.conversionLineMedicare1, '211,800', '218,000'),
    calibrationAtMedicare: slots.calibrationAtMedicare(copy.conversionLineMedicare1, '211,800', '218,000'),
    calibrationPastAimMedicare: slots.calibrationPastAimMedicare(copy.conversionLineMedicare1, '211,800', '218,000'),
    calibrationMarketplaceCrossing: [
      slots.calibrationMarketplaceCrossing(2031, null, '63,000', '53,000'),
      slots.calibrationMarketplaceCrossing(2031, '83,876', '63,000', '53,000'),
      slots.calibrationMarketplaceCrossing(2031, '83,876', null, null),
      slots.calibrationMarketplaceCrossing(2039, null, '12,000', '4,200', true),
      slots.calibrationMarketplaceCrossing(2039, '83,876', '12,000', '4,200', true),
    ].join(' '),
    rothCopayHelpShare: [slots.rothCopayHelpShare('about 1 of 100 futures'), slots.rothCopayHelpShare('fewer than 1 of 100 futures')].join(' '),
    rothDiscountEnds: [
      slots.rothDiscountEnds(
        { ends: 'from 2026 to 2029', one: false, shrinks: null },
        { ends: 'in 2026', one: true, shrinks: 'from 2027 to 2029' },
        { year: 2028, gap: '700', limit: '83,102', market: 'rough' },
        { market: 'steady', limit: { value: '84,600', year: 2026 }, span: 'from 2026 to 2029', one: false, discount: '43,000', tax: '15,000', federalOnly: false, outside: null },
        { fill: true, showNone: true },
        null,
      ),
      slots.rothDiscountEnds(
        { ends: 'in 2026', one: true, shrinks: null },
        { ends: 'in 2026', one: true, shrinks: null },
        null,
        { market: 'steady', limit: { value: '84,600', year: 2026 }, span: 'in 2026', one: true, discount: '10,300', tax: null, federalOnly: false, outside: null },
        { fill: false, showNone: true },
        null,
      ),
      slots.rothDiscountEnds(
        { ends: 'in 2027 and 2028', one: false, shrinks: 'in 2026' },
        { ends: null, one: false, shrinks: 'from 2026 to 2028' },
        { year: 2026, gap: '500', limit: '84,600', market: null },
        { market: 'steady', limit: { value: '83,876', year: 2027 }, span: 'from 2026 to 2028', one: false, discount: '25,000', tax: '14,000', federalOnly: true, outside: { years: 'in 2029', one: true } },
        { fill: true, showNone: false },
        { at: { year: 2031 }, stop: { kind: 'without', rule: 'Guardrails' } },
      ),
      slots.rothDiscountEnds(
        { ends: null, one: false, shrinks: null },
        { ends: 'in 2031', one: true, shrinks: null },
        { year: 2032, gap: null, limit: '82,400', market: 'rough' },
        { market: 'rough', limit: { value: '83,876', year: 2031 }, span: 'from 2030 to 2033', one: false, discount: '12,000', tax: '9,000', federalOnly: false, outside: { years: 'in 2034 and 2035', one: false } },
        { fill: false, showNone: false },
        { at: { year: 2036 }, stop: { kind: 'only-with', rule: 'Floor and Ceiling' } },
      ),
    ].join(' '),
    calibrationOnTheirOwn: [
      slots.calibrationOnTheirOwn({ mid: 'Alex', you: false }, { mid: 'Sam', you: false }, 2050, 85, 'brackets'),
      slots.calibrationOnTheirOwn({ mid: 'you', you: true }, { mid: 'your spouse', you: false }, 2050, 85, 'medicare'),
      slots.calibrationOnTheirOwn({ mid: 'your spouse', you: false }, { mid: 'you', you: true }, 2050, 83, 'marketplace'),
    ].join(' '),
    calibrationOnTheirOwnMiddle: [
      slots.calibrationOnTheirOwnMiddle({ possessive: 'Alex’s', mid: 'Alex', you: false }, 2048, 83),
      slots.calibrationOnTheirOwnMiddle({ possessive: 'your', mid: 'you', you: true }, 2048, 83),
      slots.calibrationOnTheirOwnMiddle({ possessive: 'your spouse’s', mid: 'your spouse', you: false }, 2048, 83),
    ].join(' '),
    taxStratCompareAssets: slots.taxStratCompareAssets('120,000', 'more', 2061, true),
    taxStratCompareTax: slots.taxStratCompareTax('48,000', 'less', false),
    taxStratCompareRmd: slots.taxStratCompareRmd('210,000', 'less', true),
    taxStratCompareConversions: [slots.taxStratCompareConversions('105,000', '0', true), slots.taxStratCompareConversions('105,000', '0', false, 2051)].join(' '),
    taxStratBarPoint: slots.taxStratBarPoint('The recommended strategy', '4,240,000'),
    taxStratChartPoint: slots.taxStratChartPoint(2034, 'Your plan today', '12,000'),
    taxStratDetailsOf: slots.taxStratDetailsOf('The recommended strategy', true),
    taxStratIrmaaLineNote: slots.taxStratIrmaaLineNote(2026, '218,000', '109,000'),
    // Act 6 · RC9, Retirement → Social Security.
    claimsCoincideOne: slots.claimsCoincideOne('Alex', 'your plan’s own ages and starting at full retirement age', 67, 2),
    claimsCoincideMany: slots.claimsCoincideMany('Your plan’s own ages and starting at full retirement age', 'Alex at 67 and Sam at 67'),
    claimsPersonAt: slots.claimsPersonAt('Sam', 67),
    claimsFixed: ([[false, false], [true, false], [false, true], [true, true]] as const).flatMap(([held, cut]) => [null, 2027].map((startsIn) => slots.claimsFixed('Sam', false, 'Sam’s', '17,500', held, cut, startsIn))).join(' '),
    claimsFixedReached: [null, 2027].flatMap((year) => [slots.claimsFixedReached('Sam', false, year), slots.claimsFixedReached('You', true, year)]).join(' '),
    claimsFixedSpousalPending: [null, 2027].map((startsIn) => slots.claimsFixedSpousalPending('Sam', false, 'Sam’s', 'you', true, startsIn)).join(' '),
    claimsNoBenefit: slots.claimsNoBenefit('You', true),
    claimsReceives: ([[false, false], [true, false], [false, true], [true, true]] as const).map((arms) => slots.claimsReceives('Alex', false, '17,500', ...arms)).join(' '),
    claimsLifetimeTotal: slots.claimsLifetimeTotal('1,050,000'),
    claimsInSteady: slots.claimsInSteady('Social Security each year'),
    claimsAgeAxis: slots.claimsAgeAxis('Alex’s'),
    claimsWorkStops: [slots.claimsWorkStops({ year: 2031 }), slots.claimsWorkStops(TWO_STOPS, 'totals'), slots.claimsWorkStops({ year: 2031 }, 'others')].join(' '),
    claimsWorkStopsNoDate: [slots.claimsWorkStopsNoDate({ year: 2040 }), slots.claimsWorkStopsNoDate({ year: 2040 }, 'totals')].join(' '),
    strategyNoFullDate: [slots.strategyNoFullDate('claims', { year: 2036 }, null), slots.strategyNoFullDate('figures', { year: 2036 }, 'Guardrails')].join(' '),
    claimsMoreHero: slots.claimsMoreHero('390,000', 'more'),
    claimsMoreLine: slots.claimsMoreLine('starting at 70', 'your plan’s own ages'),
    claimsSameLine: slots.claimsSameLine('starting at 70', 'your plan’s own ages'),
    claimsSamePaid: slots.claimsSamePaid('starting at 70', 'your plan’s own ages'),
    claimsBreakEvenAge: slots.claimsBreakEvenAge(81),
    claimsBreakEvenLine: slots.claimsBreakEvenLine('Alex’s', 2041, 'starting at 70', 'your plan’s own ages'),
    claimsNoBreakEvenLine: slots.claimsNoBreakEvenLine(2059, 'Alex’s', 95, 'starting as early as possible', 'starting at 70'),
    claimsLevelByLine: slots.claimsLevelByLine(2059, 'Alex’s', 95, 'starting at 70', 'your plan’s own ages'),
    claimsRanOut: slots.claimsRanOut('Age 70', 2049),
    claimsFigure: slots.claimsFigure('1,230,000'),
    claimsBarPoint: [slots.claimsBarPoint('Age 70', '~$1,230,000', '7 of 10'), slots.claimsBarPoint('Age 70', '~$1,230,000', '7 of 10', 'Guardrails')].join(' '),
    claimsOddsNoteWithout: slots.claimsOddsNoteWithout('Guardrails'),
    claimsOddsNoteWith: [slots.claimsOddsNoteWith('Guardrails', false, null), slots.claimsOddsNoteWith('Floor and Ceiling', true, { at: { year: 2033 }, basis: 'searched' }), slots.claimsOddsNoteWith('Guardrails', false, { at: TWO_STOPS, basis: 'window-last' }), slots.claimsOddsNoteWith('Guardrails', false, { at: TWO_STOPS, basis: 'typed' })].join(' '),
    claimsTotalsWithout: (['full', 'floor'] as const).map((t) => slots.claimsTotalsWithout('Guardrails', t)).join(' '),
    claimsRanOutWithout: slots.claimsRanOutWithout('Guardrails', 'The earliest ages', 2050),
    claimsTableLabel: slots.claimsTableLabel('Guardrails'),
    claimsNotRanked: slots.claimsNotRanked('Floor and Ceiling'),
    claimsHereWithout: (['full', 'floor'] as const).map((t) => slots.claimsHereWithout('Guardrails', t)).join(' '),
    claimsHereWhere: slots.claimsHereWhere('Guardrails'),
    claimsSearchWhyWithout: slots.claimsSearchWhyWithout('Guardrails'),
    claimsSearchWithoutHere: slots.claimsSearchWithoutHere('Guardrails'),
    claimsYearPoint: slots.claimsYearPoint('Alex’s age', 72, 'Age 70', '45,000'),
    claimsSummaryLine: [slots.claimsSummaryLine('starting at 70', 1), slots.claimsSummaryLine('starting at 70', 1, true), slots.claimsSummaryLine('starting at 70 and starting at full retirement age', 2, true)].join(' '),
    claimsOddsCounted: slots.claimsOddsCounted('7 of 10'),
    claimsSummaryOdds: [slots.claimsSummaryOdds('7 of 10 futures', '8 of 10 futures'), slots.claimsSummaryOdds('7 of 10 futures', '8 of 10 futures', 'Guardrails')].join(' '),
    claimsSummaryOddsPlan: [slots.claimsSummaryOddsPlan('8 of 10 futures'), slots.claimsSummaryOddsPlan('8 of 10 futures', 'Guardrails')].join(' '),
    claimsSearchOffer: [slots.claimsSearchOffer(81, true), slots.claimsSearchOffer(5, false)].join(' '),
    claimsSearchLooking: [slots.claimsSearchLooking(34, 81, true), slots.claimsSearchLooking(3, 5, false)].join(' '),
    claimsSearchCounting: [slots.claimsSearchCounting(3, 12, true), slots.claimsSearchCounting(2, 4, false)].join(' '),
    claimsSearchShort: slots.claimsSearchShort(34, 81),
    claimsSearchBlocked: [slots.claimsSearchBlocked({ mid: 'Sam', you: false, possessive: 'Sam’s' }, 'you', true, 69), slots.claimsSearchBlocked({ mid: 'you', you: true, possessive: 'your' }, 'Sam', false, null)].join(' '),
    claimsSearchLeftOut: [slots.claimsSearchLeftOut(30, 'Sam', false, 'you', true), slots.claimsSearchLeftOut(1, 'you', true, 'Sam', false)].join(' '),
    claimsSearchFound: [slots.claimsSearchFound(81, true), slots.claimsSearchFound(5, false)].join(' '),
    claimsSearchFoundTraded: slots.claimsSearchFoundTraded('Alex at 70, Sam at 68'),
    claimsSearchGain: slots.claimsSearchGain(61),
    claimsSearchStands: [slots.claimsSearchStands(81, true), slots.claimsSearchStands(5, false)].join(' '),
    claimsSearchOf100: [slots.claimsSearchOf100(91), slots.claimsSearchOf100(100), slots.claimsSearchOf100(0)].join(' '),
    claimsSearchRowAlone: [slots.claimsSearchRowAlone('Sam', false), slots.claimsSearchRowAlone('you', true)].join(' '),
    claimsSearchRange: slots.claimsSearchRange('Alex', 62),
    claimsSearchTried: [slots.claimsSearchTried(81, ['Alex from 62 to 70', 'Sam from 62 to 70'], true), slots.claimsSearchTried(5, ['Sam from 66 to 70'], false)].join(' '),
    claimsSearchTwoSets: slots.claimsSearchTwoSets('16,000'),
    claimsStepsHeading: slots.claimsStepsHeading('Age 70'),
    claimsStepFiles: slots.claimsStepFiles('Alex', false, 70, 2030),
    claimsStepClaimed: [null, 2027].map((startsIn) => slots.claimsStepClaimed('You', true, startsIn)).join(' '),
    claimsStepSpousalPending: [null, 2027].map((startsIn) => slots.claimsStepSpousalPending('Sam', false, 'Sam’s', 'you', true, startsIn)).join(' '),
    claimsNoChoiceLeftStarts: slots.claimsNoChoiceLeftStarts(2027),
    claimsNoChoiceLeftStartsOne: slots.claimsNoChoiceLeftStartsOne(2027),
    claimsAsOfBuild: slots.claimsAsOfBuild(2025),
    // === lane-op-b: the plan for the one of a couple who is left ===
    healthMedicareStartYours: [slots.healthMedicareStartYours('2,400', 0, 2026), slots.healthMedicareStartYours('2,400', 4, 2030)].join(' '),
    healthExtrasAddYours: slots.healthExtrasAddYours('2,900'),
    healthCostNetFullYours: slots.healthCostNetFullYours('16,600', 2026),
    healthMixedRoomYours: slots.healthMixedRoomYours('in 2030', false, 2030, '71,300', '88,200', '16,900'),
    healthMixedPastYours: slots.healthMixedPastYours('in 2030', false, '66,000', '66,000', 1, 1),
    healthStepNextYours: [
      slots.healthStepNextYours(2028, '115,000', '60,000', '55,000', '1,100', null, null),
      slots.healthStepNextYours(2028, '115,000', '60,000', '55,000', '1,100', 2030, { year: 2030, addFormatted: '500', months: 5, bothEnrolled: false }),
    ].join(' '),
    healthStepLimitFirstYours: [
      slots.healthStepLimitFirstYours(2030, '66,000', null, true, '115,000', '1,100', null, null),
      slots.healthStepLimitFirstYours(2030, '66,000', 7, false, '115,000', '1,100', 2032, null),
    ].join(' '),
    healthStepDiscountShrinksYours: slots.healthStepDiscountShrinksYours(2028, '115,000', '1,100', 2030, null),
    claimsSurvivorOne: [
      slots.claimsSurvivorOne('Sam’s', '28,000', null, false, false, true),
      slots.claimsSurvivorOne('your spouse’s', '28,000', 2027, true, true, true),
      slots.claimsSurvivorOne('Sam’s', '28,000', 2030, false, false, false),
      slots.claimsSurvivorOne('Sam’s', '28,000', 2026, false, false, true, true),
    ].join(' '),
    claimsReceivesOne: [slots.claimsReceivesOne('24,000', false, false), slots.claimsReceivesOne('24,000', true, true)].join(' '),
    claimsLifetimeTotalOne: slots.claimsLifetimeTotalOne('640,000'),
    claimsMoreLineOne: slots.claimsMoreLineOne('starting at 70', 'your plan’s own age'),
    claimsSameLineOne: slots.claimsSameLineOne('starting at 70', 'your plan’s own age'),
    claimsBarPointOne: [slots.claimsBarPointOne('Age 70', '~$640,000', '9 of 10', null), slots.claimsBarPointOne('Age 70', '~$640,000', '9 of 10', 'Guardrails')].join(' '),
    claimsOddsNoteWithoutOne: slots.claimsOddsNoteWithoutOne('Guardrails'),
    claimsSummaryOddsOne: slots.claimsSummaryOddsOne('9 of 10 futures', '8 of 10 futures', null),
    claimsSummaryOddsPlanOne: slots.claimsSummaryOddsPlanOne('8 of 10 futures', 'Guardrails'),
    claimsStepOwnOne: slots.claimsStepOwnOne(67, 2031),
    claimsStepSurvivorOne: slots.claimsStepSurvivorOne('Sam’s', 62, 2028),
    settingsRecordOne: slots.settingsRecordOne('Sam’s'),
    settingsAgePastOne: [slots.settingsAgePastOne('cut', 82, 2026, false), slots.settingsAgePastOne('raise', 82, 2026, true)].join(' '),
    settingsSaleLineOne: [slots.settingsSaleLineOne('500,000', '250,000', 2027), slots.settingsSaleLineOne('500,000', '250,000', null)].join(' '),
    settingsSurtaxLineOne: slots.settingsSurtaxLineOne('3.8', '200,000'),
    taxPassedYearOne: [slots.taxPassedYearOne('Sam', 2026), slots.taxPassedYearOne('your spouse', 2026)].join(' '),
    taxIrmaaLineNoteOne: slots.taxIrmaaLineNoteOne(2026, '109,000'),
    // === end of lane-op-b ===
    healthInSteady: slots.healthInSteady('Health premiums each year, for the two of you together'),
    healthAxisNote: slots.healthAxisNote('Alex’s age'),
    healthFigure: slots.healthFigure('330,000'),
    healthYearPoint: slots.healthYearPoint('Alex’s age', 72, 2037, 'Medicare Part B, before any surcharge', '6,500', false),
    healthLifetimeAca: [slots.healthLifetimeAca('41,000'), slots.healthLifetimeAca('41,000', true)].join(' '),
    rdSpendNoteOtherCover: [true, false].map((l) => slots.rdSpendNoteOtherCover(l, l)).join(' '),
    healthLifetimeMedicare: slots.healthLifetimeMedicare('290,000'),
    healthCliffLabel: slots.healthCliffLabel(2),
    healthCliffPoint: slots.healthCliffPoint(75, 80, 'Alex’s age', 2),
    healthCliffCaption: slots.healthCliffCaption('Alex’s age', [
      { from: 61, to: 61, label: slots.healthCliffLabel(10) },
      { from: 62, to: 63, label: slots.healthCliffLabel(6) },
    ]),
    healthRanOut: slots.healthRanOut(2052),
    healthPersonLifetime: slots.healthPersonLifetime('your spouse’s', 'essentials'),
    healthPersonYears: slots.healthPersonYears('Alex’s age'),
    healthPersonBandPoint: slots.healthPersonBandPoint('Alex', copy.healthBandBefore65, '41,000', false),
    healthPersonYearPoint: [
      slots.healthPersonYearPoint('Alex’s age', 72, 2037, 'medicare', '6,500', false),
      slots.healthPersonYearPoint('Alex’s age', 65, 2030, 'marketplace-then-medicare', '9,500', true),
      slots.healthPersonYearPoint('Alex’s age', 65, 2030, 'other-then-medicare', '9,500', true),
    ].join(' '),
    healthTurning65Both: [slots.healthTurning65Both(2030, 'Alex', 5), slots.healthTurning65Both(null, 'you', 11), slots.healthTurning65Both(2030, 'Alex', 5, true)].join(' '),
    healthTurning65Medicare: [slots.healthTurning65Medicare(2030, 'Alex', 7), slots.healthTurning65Medicare(null, 'you', 1)].join(' '),
    healthTurning65Whole: [slots.healthTurning65Whole('Alex', 2027), slots.healthTurning65Whole('you', 2027)].join(' '),
    healthTurning65Blank: [slots.healthTurning65Blank('Alex’s', 'Alex', 2030), slots.healthTurning65Blank('your', 'you', 2030)].join(' '),
    healthTurning65BlankBoth: [slots.healthTurning65BlankBoth({ mid: 'Alex', year: 2030 }, { mid: 'Sam', year: 2032 }), slots.healthTurning65BlankBoth({ mid: 'you', year: 2030 }, null)].join(' '),
    healthPersonNoPremium: [slots.healthPersonNoPremium('Alex', '2026 to 2028'), slots.healthPersonNoPremium('Alex', '2026', true)].join(' '),
    healthPersonBandThin: slots.healthPersonBandThin('your spouse', 80),
    healthChartsStop: slots.healthChartsStop('Alex’s age', 85),
    healthMedicareOneLeft: slots.healthMedicareOneLeft('Alex’s age', 83, 2048),
    healthStopsIn: slots.healthStopsIn({ year: 2030 }),
    healthNoDate: slots.healthNoDate({ year: 2040 }),
    healthStopsStyle: slots.healthStopsStyle({ year: 2033 }, 'Guardrails'),
    healthNoDateStyle: slots.healthNoDateStyle({ year: 2036 }, 'Floor and Ceiling'),
    stressPctLess: slots.stressPctLess(20),
    stressPctHigher: slots.stressPctHigher(50),
    stressPointsLess: slots.stressPointsLess(1) + ' / ' + slots.stressPointsLess(3),
    stressPointsHigher: slots.stressPointsHigher(1) + ' / ' + slots.stressPointsHigher(3),
    stressPctDrop: slots.stressPctDrop(20),
    stressYearsLonger: slots.stressYearsLonger(1) + ' / ' + slots.stressYearsLonger(5),
    stressBaseDropNow: slots.stressBaseDropNow('624,000', '1,040,000', 20, '124,800'),
    stressBaseDropNowWhatIf: slots.stressBaseDropNowWhatIf('624,000', '1,040,000', 20, '124,800'),
    stressBaseDropAtRetirement: [false, true].map((w) => slots.stressBaseDropAtRetirement('624,000', 20, '124,800', w)).join(' '),
    stressBaseDropAtRetirementMiddle: slots.stressBaseDropAtRetirementMiddle('1,170,000', 20, '234,000'),
    stressCombinedHowLikely: [2, 3, 7].map((n) => slots.stressCombinedHowLikely(n)).join(' / '),
    stressSomeOff: [slots.stressSomeOff(1, true), slots.stressSomeOff(5, true), slots.stressSomeOff(6, false)].join(' / '),
    stressBaseTaxes: slots.stressBaseTaxes(20, '1,200'),
    stressBaseTaxesOwn:
      slots.stressBaseTaxesOwn(2026, '5,400', 20, '6,500', false, null) +
      ' / ' +
      slots.stressBaseTaxesOwn(2026, '5,400', 20, '6,500', false, 'state-unpriced') +
      ' / ' +
      slots.stressBaseTaxesOwn(2026, '18,000', 20, '22,000', true, 'pennsylvania-pay') +
      ' / ' +
      slots.stressBaseTaxesOwn(2026, '5,400', 20, '6,500', false, null, true),
    stressBaseSs:
      slots.stressBaseSs(['2,800'], ['2,240'], false, 20) +
      ' / ' +
      slots.stressBaseSs(['2,000', '2,000'], ['1,600', '1,600'], false, 20) +
      ' / ' +
      slots.stressBaseSs(['2,415', '1,900'], ['2,053', '1,615'], true, 15),
    stressBaseSsOnCut:
      slots.stressBaseSsOnCut(['2,240'], ['1,792'], false, 20) +
      ' / ' +
      slots.stressBaseSsOnCut(['1,600', '1,600'], ['1,280', '1,280'], false, 20) +
      ' / ' +
      slots.stressBaseSsOnCut(['2,053', '1,615'], ['1,745', '1,373'], true, 15),
    stressMeanAbout: slots.stressMeanAbout('4', false) + ' / ' + slots.stressMeanAbout('0.9', true),
    stressBaseInflation: slots.stressBaseInflation('1', 'about 5%', 'about 4%', 'about 1%', 'a loss of about 0.9%'),
    stressBasePremiums: [slots.stressBasePremiums(20, { was: '1,000', now: '1,200', about: false }, { was: '7,350', now: '8,820', about: true }), slots.stressBasePremiums(100, { was: '1,000', now: '2,000', about: true }, null), slots.stressBasePremiums(20, null, null), slots.stressBasePremiums(20, null, null, { was: '1,370', now: '1,644', about: false }), slots.stressBasePremiums(20, { was: '1,000', now: '1,200', about: false }, null, { was: '1,370', now: '1,644', about: false })].join(' / '),
    stressBaseOop: slots.stressBaseOop('4,000', '6,000', '2,000', false, false) + ' / ' + slots.stressBaseOop('4,005', '4,406', '401', true, true),
    stressBaseCash: slots.stressBaseCash('about 0.7%', 'a loss of about 1.3%'),
    stressBaseReturns: slots.stressBaseReturns('about 5%', 'about 4%', 'about 1%', 'about 0%'),
    // Each line that speaks of Baseline's count, and Baseline's own name: with no style, with one, and on the essentials.
    stressAboveCoupleYears: BASELINES.map((plan) => slots.stressAboveCoupleYears(['Longer life'], plan)).join(' '),
    stressAboveSocialSecurity: BASELINES.map((plan) => slots.stressAboveSocialSecurity(['Social Security'], plan)).join(' '),
    stressAboveSmallerSavings: BASELINES.map((plan) => slots.stressAboveSmallerSavings(['Market drop now', 'Lower returns'], plan)).join(' '),
    stressAbovePremiums: BASELINES.map((plan) => slots.stressAbovePremiums(['Health premiums'], plan)).join(' '),
    stressRefusedNoPremiums: [slots.stressRefusedNoPremiums(), slots.stressRefusedNoPremiums(true)].join(' '),
    stressAboveFixedDollars: BASELINES.map((plan) => slots.stressAboveFixedDollars(['Higher inflation'], plan)).join(' '),
    stressBaselinePlan: BASELINES.map((plan) => slots.stressBaselinePlan(plan)).join(' '),
    stressIntroWithout: [slots.stressIntroWithout({ rule: 'Guardrails', track: 'full' }), slots.stressIntroWithout({ rule: 'Guardrails', track: 'floor' })].join(' '),
    stressDescription: [
      slots.stressDescription(null, { drawn: true }, { drawn: true }),
      slots.stressDescription({ rule: 'Guardrails', track: 'full' }, { drawn: true }, { drawn: false, count: '0 of 10' }),
      slots.stressDescription({ rule: 'Guardrails', track: 'floor' }, { drawn: false, count: '0 of 10' }, null),
    ].join(' '),
    stressIntroWith: [slots.stressIntroWith('Floor and Ceiling'), slots.stressIntroWith('Floor and Ceiling', true)].join(' '),
    stressReadsAtNoDateWith: slots.stressReadsAtNoDateWith('if you stop in 2036', 'Guardrails'),
    stressBarUnread: slots.stressBarUnread('Lower returns', 'Floor and Ceiling'),
    stressBarUnreadWhy: slots.stressBarUnreadWhy('Guardrails'),
    stressAboveCuts: [['Market drop now'], ['Market drop now', 'Combined']].map((names) => slots.stressAboveCuts(names, 'Guardrails')).join(' '),
    stressTableLabel: slots.stressTableLabel('Floor and Ceiling'),
    stressTableWith: slots.stressTableWith('Guardrails'),
    stressTableExpects: slots.stressTableExpects(['Higher inflation', 'Lower returns', 'Combined'], 'Floor and Ceiling'),
    stressTableBeforeStyle: [['Market drop now'], ['Market drop now', 'Market drop when you stop']].map((names) => slots.stressTableBeforeStyle(names, 'Guardrails')).join(' '),
    stressTableLower: slots.stressTableLower('Floor and Ceiling'),
    ruleScopeOnlyEssentialsDated: slots.ruleScopeOnlyEssentialsDated('Floor and Ceiling', 2036),
    stressNoBarAtDate: slots.stressNoBarAtDate('Guardrails'),
    stressRuleScopeWhatIf: slots.stressRuleScopeWhatIf('Guardrails'),
    stressReadsAtLever: slots.stressReadsAtLever('if you stop in 2031'),
    stressReadsAtNoDateWhatIf: slots.stressReadsAtNoDateWhatIf('if you stop in 2036'),
    stressRefusedStopsFirstYearWhatIf: [false, true].map((on) => slots.stressRefusedStopsFirstYearWhatIf('Market drop when you stop', 'Market drop now', on)).join(' '),
    stressRefusedNoStocks: [slots.stressRefusedNoStocks('Market drop now'), slots.stressRefusedNoStocks('Market drop now', true)].join(' '),
    stressRefusedNoStocksYet: [slots.stressRefusedNoStocksYet('Market drop now'), slots.stressRefusedNoStocksYet('Market drop now', true)].join(' '),
    stressRefusedNoStocksAtStop: [slots.stressRefusedNoStocksAtStop('Market drop when you stop'), slots.stressRefusedNoStocksAtStop('Market drop when you stop', true)].join(' '),
    stressRefusedNoWorkYears: slots.stressRefusedNoWorkYears('Market drop when you stop', 'Market drop now'),
    stressRefusedStopsFirstYear: [slots.stressRefusedStopsFirstYear('Market drop when you stop', 'Market drop now'), slots.stressRefusedStopsFirstYear('Market drop when you stop', 'Market drop now', false)].join(' '),
    stressBarPoint: slots.stressBarPoint('Social Security', '20% less', '7 of 10'),
    stressReadsAt: `${slots.stressReadsAt('if you stop in 2031')} ${slots.stressReadsAt('if you stop in 2031', true)} ${slots.stressReadsAt('if you’d stopped in 2025', false, true)}`,
    stressReadsAtNoDate: `${slots.stressReadsAtNoDate('if you stop in 2036')} ${slots.stressReadsAtNoDate('if you stop in 2036', true)}`,
    stressBarError: slots.stressBarError('Social Security'),
    stressBarWithheld: slots.stressBarWithheld('Combined'),
    stressBarNotRun: [slots.stressBarNotRun('Combined'), slots.stressBarNotRun('Combined', true)].join(' '),
    stressSameCount: BASELINES.map((plan) => slots.stressSameCount(['Social Security', 'Combined'], '9 of 10', true, plan)).join(' '),
    stressSameCountAtFloor: BASELINES.map((plan) => slots.stressSameCountAtFloor(['Social Security'], plan)).join(' '),
    stressCombinedHolds: BASELINES.map((plan) => slots.stressCombinedHolds(['Social Security'], plan)).join(' '),
    stressCombinedLower: slots.stressCombinedLower('3 of 10'),
    stressCombinedLowerAfterSame: slots.stressCombinedLowerAfterSame('3 of 10'),
    stressNotRun: slots.stressNotRun(['Medical costs', 'Marketplace discount']),
    assetPct: slots.assetPct(62),
    assetCentre: slots.assetCentre(62, 28, 10),
    assetSlicePoint: slots.assetSlicePoint('Stocks', 62),
    assetShift: slots.assetShift(-12),
    assetShiftPoint: slots.assetShiftPoint('Bonds', '−12%'),
    assetScopeOwner: slots.assetScopeOwner('your spouse’s'),
    assetScopeBucket: slots.assetScopeBucket('Pre-tax'),
    assetWhatIfFrom: slots.assetWhatIfFrom('New what-if'),
    assetUnresolved: slots.assetUnresolved(['your Roth IRA', 'Sam’s 401(k)'], true),
    assetOneMixLine: slots.assetOneMixLine(62),
    assetOneMixLinePath: slots.assetOneMixLinePath(62, 2026, 40, 2040),
    yieldMixMoves: slots.yieldMixMoves(2040),
    taxDeductionsLoss: slots.taxDeductionsLoss(2026),
    taxDeductionsLossHelp: slots.taxDeductionsLossHelp(2026),
    taxDeductionsLossOther: slots.taxDeductionsLossOther('3,000'),
    taxDeductionsLossOldCard: slots.taxDeductionsLossOldCard(2026, 2027),
    taxDeductionsLossOldDrawer: slots.taxDeductionsLossOldDrawer('24,000', 2026, 2027),
    taxYearPastLosses: [slots.taxYearPastLosses(2027, '$8,000', '$3,000', null, '$13,000'), slots.taxYearPastLosses(2027, '$8,000', null, null, null), slots.taxYearPastLosses(2027, null, '$3,000', '$2,500', '$9,500'), slots.taxYearPastLosses(2027, '$8,000', '$3,000', null, '$13,000', true)].join(' '),
    taxDeductionsWaiting: [slots.taxDeductionsWaiting('property tax'), slots.taxDeductionsWaiting('giving'), slots.taxDeductionsWaiting('both')].join(' '),
    taxDeductionsRowYearly: slots.taxDeductionsRowYearly('$9,000'),
    taxDeductionsLoanItem: slots.taxDeductionsLoanItem('Mortgage', '300,000'),
    taxDeductionsFactSaltCap: slots.taxDeductionsFactSaltCap('40,400', 2026, '10,000', 2030),
    taxDeductionsFactLoans: slots.taxDeductionsFactLoans('750,000'),
    taxDeductionsFactMedical: slots.taxDeductionsFactMedical('7.5'),
    taxDeductionsFactHomeSold: slots.taxDeductionsFactHomeSold(2031),
    taxDeductionsFactState: slots.taxDeductionsFactState('Pennsylvania'),
    taxDeductionsFactStateHome: slots.taxDeductionsFactStateHome('20,000'),
    taxYearItemized: slots.taxYearItemized(2027, '$62,000'),
    taxYearStandard: slots.taxYearStandard(2027),
    form1040PartGiving: slots.form1040PartGiving('0.5'),
    form1040PartMedical: slots.form1040PartMedical('7.5'),
    form1040GivenWhy: slots.form1040GivenWhy('$6,000'),
    mapsHomeSalePastLosses: [slots.mapsHomeSalePastLosses('40,000'), slots.mapsHomeSalePastLosses('40,000', true)].join(' '),
    calibrationPiecesPastLossesChart: slots.calibrationPiecesPastLossesChart('3,000'),
    mixPathValue: slots.mixPathValue(40, 50, 10, 2040),
    mixPathToday: slots.mixPathToday(62, 30, 8),
    mixPathFromHelp: slots.mixPathFromHelp(2026),
    mixPathByRange: slots.mixPathByRange(2027, 2086),
    mixPathFromRange: [slots.mixPathFromRange(2026, 2039), slots.mixPathFromRange(2026, 2026)].join(' '),
    mixPathMoves: slots.mixPathMoves(2026, 2040),
    mixPathMovesOnce: slots.mixPathMovesOnce(2031),
    mixPathPassed: slots.mixPathPassed(2025, 2026),
    mixPathAndAfter: slots.mixPathAndAfter(2040),
    mixPathHeldYears: slots.mixPathHeldYears(2026, 2030),
    mixPathPoint: slots.mixPathPoint('Alex’s age 62', 'Stocks', 60),
    balancesOwedLine: [slots.balancesOwedLine(['your 401(k)']), slots.balancesOwedLine(['your 401(k)', 'Sam’s Roth IRA'])].join(' '),
    assetOwed: [slots.assetOwed(['your 401(k)']), slots.assetOwed(['your 401(k)', 'Sam’s Roth IRA'])].join(' '),
    taxAllocOwed: [slots.taxAllocOwed(['your 401(k)']), slots.taxAllocOwed(['your 401(k)', 'Sam’s Roth IRA'])].join(' '),
    taxAllocPoint: slots.taxAllocPoint('Pre-tax', '$700,000'),
    taxAllocListTitle: slots.taxAllocListTitle('Roth', 2),
    singleStocksCount: [slots.singleStocksCount(0, 5, false), slots.singleStocksCount(0, 5, true), slots.singleStocksCount(1, 5, false), slots.singleStocksCount(3, 12, true)].join(' '),
    singleStocksLimitValue: slots.singleStocksLimitValue(5),
    singleStocksShare: [slots.singleStocksShare(0), slots.singleStocksShare(24)].join(' '),
    singleStocksMark: slots.singleStocksMark(5),
    singleStocksTogether: [slots.singleStocksTogether('$40,000', 8), slots.singleStocksTogether('$400', 0)].join(' '),
    singleStocksSavings: slots.singleStocksSavings('$500,000'),
    singleStocksNeedsBalance: [slots.singleStocksNeedsBalance(['your 401(k)']), slots.singleStocksNeedsBalance(['your 401(k)', 'Sam’s Roth IRA'])].join(' '),
    singleStocksUnread: [slots.singleStocksUnread(['your 401(k)'], false), slots.singleStocksUnread(['your 401(k)', 'Sam’s Roth IRA'], true)].join(' '),
    singleStocksHow: slots.singleStocksHow(copy.tickerWhatStock, copy.shellPageNetWorth),
    singleStocksLimitNote: slots.singleStocksLimitNote(5),
    holdingsTableGain: slots.holdingsTableGain('$80,000'),
    holdingsTableLoss: slots.holdingsTableLoss('$10,000'),
    holdingsTableMix: slots.holdingsTableMix(60, 30, 10),
    holdingsTableTaxable: [slots.holdingsTableTaxable(2, '$400,000', '$290,000', slots.holdingsTableGain('$110,000')), slots.holdingsTableTaxable(1, '$400,000', '$400,000', copy.holdingsTableNoGain)].join(' '),
    holdingsTableWholeAccount: slots.holdingsTableWholeAccount('Sam’s brokerage account', '$60,000', slots.holdingsTableLoss('$4,000')),
    holdingsTableCostOwed: slots.holdingsTableCostOwed(['your brokerage account', 'Sam’s brokerage account']),
    holdingsTableScaled: [slots.holdingsTableScaled(['your brokerage account'], false), slots.holdingsTableScaled(['your brokerage account', 'Sam’s brokerage account'], true)].join(' '),
    pastSpendLead: slots.pastSpendLead('$20,240', 'December 2025', 'November 2026'),
    pastSpendAgainst: (['more', 'less', 'same'] as const).map((way) => [slots.pastSpendAgainst(way, '$1,040', '$19,200', false), slots.pastSpendAgainst(way, '$1,040', '$19,200', true)].join(' ')).join(' '),
    pastSpendLeaveOut: [slots.pastSpendLeaveOut(false), slots.pastSpendLeaveOut(true)].join(' '),
    pastSpendOwnPart: slots.pastSpendOwnPart('$540', '$19,200'),
    pastSpendWaiting: [slots.pastSpendWaiting(1, ['Travel'], '$12,000'), slots.pastSpendWaiting(2, ['Travel', 'Gifts'], '$14,000'), slots.pastSpendWaiting(5, null, '$20,000')].join(' '),
    pastSpendMedicalOwed: slots.pastSpendMedicalOwed(copy.profileMedicalName),
    pastSpendSoFar: [slots.pastSpendSoFar(1, 'November 2026'), slots.pastSpendSoFar(3, 'November 2026')].join(' '),
    pastSpendMissing: [slots.pastSpendMissing(1, ['March 2026']), slots.pastSpendMissing(2, ['March 2026', 'April 2026']), slots.pastSpendMissing(9, null)].join(' '),
    pastSpendLater: [slots.pastSpendLater(1, ['December 2026']), slots.pastSpendLater(2, ['December 2026', 'January 2027']), slots.pastSpendLater(5, null)].join(' '),
    pastSpendAYear: slots.pastSpendAYear('$10,320'),
    pastSpendAMonth: slots.pastSpendAMonth('$860'),
    pastSpendGap: [slots.pastSpendGap('$60', 'more'), slots.pastSpendGap('$600', 'less')].join(' '),
    pastSpendIn: [slots.pastSpendIn(1), slots.pastSpendIn(3)].join(' '),
    pastSpendInPart: slots.pastSpendInPart(6),
    pastSpendAverage: [slots.pastSpendAverage(1), slots.pastSpendAverage(3)].join(' '),
    pastSpendPart: slots.pastSpendPart('Internet', 6, '$1,200'),
    pastSpendWorking: [slots.pastSpendWorking(['Commuting'], '$1,200'), slots.pastSpendWorking(['Commuting', 'Work lunches'], '$2,400')].join(' '),
    pastSpendAside: [slots.pastSpendAside('Car', 'repeats', '$30,000 every 8 years', null), slots.pastSpendAside('Travel', 'starts', '$6,000 a year', '$400')].join(' '),
    pastSpendAsidePaidNow: [slots.pastSpendAsidePaidNow('Travel', 'starts', '$6,000 a year'), slots.pastSpendAsidePaidNow('Car', 'repeats', '$30,000 every 8 years')].join(' '),
    pastSpendEnds: [slots.pastSpendEnds(['Internet']), slots.pastSpendEnds(['Internet', 'Boat'])].join(' '),
    pastSpendLast: slots.pastSpendLast('$812', 'October 2026'),
    pastSpendAlso: [slots.pastSpendAlso('$28,500', ['Car']), slots.pastSpendAlso('$30,000', ['Car', 'Boat'])].join(' '),
    pastSpendNewLine: slots.pastSpendNewLine(1),
    pastSpendTwin: slots.pastSpendTwin('Other', '$200 a month'),
    pastSpendFinish: slots.pastSpendFinish('November 2026'),
    pastSpendNotOver: slots.pastSpendNotOver('December 2026'),
    errPastSpendTooLarge: slots.errPastSpendTooLarge('$1,000,000,000'),
    errPastSpendTwice: slots.errPastSpendTwice('Lawn care'),
    cushionCovers: [slots.cushionCovers(0, false, false), slots.cushionCovers(1, true, false), slots.cushionCovers(2.9, false, true), slots.cushionCovers(14, true, true)].join(' '),
    cushionMonthsValue: [slots.cushionMonthsValue(1), slots.cushionMonthsValue(3)].join(' '),
    cushionTargetLabel: [slots.cushionTargetLabel(1), slots.cushionTargetLabel(3)].join(' '),
    cushionAbove: [slots.cushionAbove('$8,000', 1, '$6,000'), slots.cushionAbove('$8,000', 3, '$18,000')].join(' '),
    cushionShort: [slots.cushionShort('$8,000', 1, '$6,000'), slots.cushionShort('$8,000', 3, '$18,000')].join(' '),
    cushionAtTarget: [slots.cushionAtTarget(1, '$6,000'), slots.cushionAtTarget(3, '$18,000')].join(' '),
    cushionEachMonth: slots.cushionEachMonth('$6,000'),
    cushionCashIn: slots.cushionCashIn('Sam’s brokerage account'),
    cushionCashAlone: [slots.cushionCashAlone('$40,000', false), slots.cushionCashAlone('$40,000', true)].join(' '),
    cushionMedicalBlank: slots.cushionMedicalBlank(copy.profileMedicalName),
    cushionPayoffLump: slots.cushionPayoffLump(2026, '$150,000', 'Mortgage'),
    cushionNeedsExpenses: slots.cushionNeedsExpenses(copy.profileWorkingCostName, copy.shellModuleProfile, copy.shellPageExpenses),
    cushionNoExpenses: slots.cushionNoExpenses(copy.profileKindLiving),
    cushionUnread: [slots.cushionUnread(['your brokerage account'], false), slots.cushionUnread(['your brokerage account', 'Sam’s brokerage account'], true)].join(' '),
    cushionTargetNote: slots.cushionTargetNote(3),
    confidenceCutNote: [slots.confidenceCutNote(93, 92, 2), slots.confidenceCutNote(93, 92, 1)].join(' '),
    bandClockCutDesc: slots.bandClockCutDesc(93, 92),
  }

  it('the year-by-year table never calls its one future typical, average, expected or median (U7; the one-future record §5.1)', () => {
    const workbench = [
      ...entries.filter(([key]) => key.startsWith('workbench')).map(([key, text]) => [key, text] as const),
      ...Object.entries(SLOT_RENDER).filter(([key]) => key.startsWith('workbench')),
    ]
    expect(workbench.length).toBeGreaterThan(40)
    for (const [key, text] of workbench) {
      for (const re of ONE_FUTURE_BANNED) expect(re.test(text), `${key}: "${text}"`).toBe(false)
    }
    // The rule bites: a planted heading that calls the steady future typical fails it.
    expect(ONE_FUTURE_BANNED.some((re) => re.test('One future, in a typical market'))).toBe(true)
    expect(ONE_FUTURE_BANNED.some((re) => re.test('the middle of the range'))).toBe(true)
  })

  it('every U10 delta-readout slot WEARS a hedge (the control readouts are slot-composed, so the require-hedge sweep must reach the rendered samples here)', () => {
    const deltaSlots = [
      'sequencingDelta',
    ] as const
    for (const name of deltaSlots) {
      expect(lintCopy(SLOT_RENDER[name], ['require-hedge']), `${name}: "${SLOT_RENDER[name]}"`).toEqual([])
    }
  })

  it('every slot has a render sample — no silent no-op (burned/070)', () => {
    expect(Object.keys(SLOT_RENDER).sort()).toEqual(Object.keys(slots).sort())
  })

  it('slot outputs hold the verdict voice (no advice / superlative / false-certainty; catastrophe on survivor)', () => {
    for (const [name, rendered] of Object.entries(SLOT_RENDER)) {
      const gates: CopyGate[] = ['false-certainty', 'advice-verb', 'superlative', 'survival-claim']
      // mortality net (not just survivor): the already-failing rethink clause is catastrophe-gated too.
      if (isMortalityKey(name)) gates.push('catastrophe')
      expect(lintCopy(rendered, gates), `${name}: "${rendered}"`).toEqual([])
    }
  })

  it('gap 9’s U7: the rule’s age words, both branches (a named first person and none), hold the voice and read as typed', () => {
    expect(slots.probabilityRuleWhose('Alex')).toBe('Alex’s')
    expect(slots.probabilityRuleWhose('')).toBe('your')
    expect(slots.probabilityRuleWhen('Alex', 90)).toBe('when Alex is 90')
    expect(slots.probabilityRuleWhen('', 85)).toBe('when you are 85')
    for (const rendered of [slots.probabilityRuleWhose(''), slots.probabilityRuleWhen('', 85), slots.probabilityRuleFactDriftNone(slots.probabilityRuleWhose(''))]) {
      expect(lintCopy(rendered, ['false-certainty', 'advice-verb', 'superlative', 'survival-claim']), rendered).toEqual([])
    }
  })

  it('the crowned schedule\'s SINGULAR passed arm holds the same voice — the catalog samples only the plural (one sample per key)', () => {
    // The at/past-RMD one-year clamp renders this arm on every aged vault; a catalog keyed one-sample-per-slot
    // never reaches it, so it is swept here under the slot gates (no free-numeral — a calendar year is the
    // sanctioned numeric channel, the same split the SLOT_RENDER loop applies).
    const rendered = slots.rothPlanRanked('43,000', 1, 2026, true)
    expect(rendered, 'number agreement').not.toContain('years')
    expect(lintCopy(rendered, ['false-certainty', 'advice-verb', 'superlative']), rendered).toEqual([])
  })

  it('verdict money-clauses hardcode no numeral in the template (slot-discipline)', () => {
    const S = '§§§' // a non-numeric sentinel — any digit left is a hardcoded one in the template
    for (const rendered of [
      slots.verdictRoomClause(S),
      slots.verdictTrimClause(S),
      slots.verdictRoomLead(S),
      slots.verdictRoomSized(S, S),
      slots.verdictRoomWithinStep(S),
      slots.verdictRoomSurvivorShort(S),
      slots.verdictTrimLead(S),
      slots.verdictTrimSized(S, S),
      slots.verdictSurvivorStepDown(S, S),
      slots.verdictSurvivorSpendBasis(S, S, null),
      slots.verdictSurvivorSpendBasis(S, S, { rule: 'Floor and Ceiling' }),
      slots.verdictSurvivorSpendBasis(S, S, 'either'),
    ]) {
      expect(lintCopy(rendered, ['free-numeral']), rendered).toEqual([])
    }
    for (const state of ['borderline', 'on-track'] as const) expect(lintCopy(slots.verdictHoldClause(state), ['free-numeral']), state).toEqual([])
    expect(lintCopy(slots.verdictRethinkClause(), ['free-numeral'])).toEqual([]) // figure-less by construction
  })

  it('the survivor row’s spending-basis line names both figures, is survivor-scoped, and never implies premiums are inside it or names a share (ruled 2026-10-14)', () => {
    // The register's Tier 1 *The survivor card's "still covers you" never says what spending it assumes…*,
    // RULED in by Briggsy 2026-10-14 (b9-toronto1, "All three recs"): both figures slotted; the words are the pilot's.
    expect(slots.verdictSurvivorSpendBasis('4,960', '6,500', null)).toBe(
      'B9 starts from about $4,960 a month of spending on your own (today: $6,500 together).',
    )
    // U11's cold read: the basis the survivor row reads (R8 and B16), by name.
    expect(slots.verdictSurvivorSpendBasis('4,790', '5,470', { rule: 'Guardrails' })).toBe(
      'B9 starts from about $4,790 a month of spending on your own, without Guardrails (today: $5,470 together).',
    )
    expect(slots.verdictSurvivorSpendBasis('4,790', '5,470', 'either')).toBe(
      'B9 starts from about $4,790 a month of spending on your own, without either side’s spending style (today: $5,470 together).',
    )
    // Scope: the survivor family (catastrophe lexicon) AND the verdict surface (free-numeral + superlative).
    expect(isMortalityKey('verdictSurvivorSpendBasis')).toBe(true)
    expect(isVerdictKey('verdictSurvivorSpendBasis')).toBe(true)
    for (const without of [null, { rule: 'Guardrails' }, { rule: 'Floor and Ceiling' }, 'either'] as const) {
      const rendered = slots.verdictSurvivorSpendBasis('§§§', '§§§', without)
      expect(lintCopy(rendered, ['catastrophe', 'free-numeral', 'superlative', 'false-certainty', 'advice-verb', 'survival-claim'])).toEqual([])
      // The ⚑ NEGATIVES on the entry: premiums (ACA / Medicare / IRMAA) are charged ON TOP of both figures,
      // so the line never reads as all-in; and the share is never named (75 % is false on `budget`: 87.7 %).
      expect(rendered).not.toMatch(/premium|insurance|medicare|all[- ]in|everything|includ|covers? (all|every)/i)
      expect(rendered).not.toMatch(/three[- ]quarters|quarter|percent|%|ratio|share/i)
      // Never a claim that the survivor verdict covers TODAY's spend (the entry's second NEGATIVE): "today"
      // scopes the couple's figure, and the survivor figure is the one the verdict assumes.
      expect(rendered.indexOf('on your own')).toBeLessThan(rendered.indexOf('today'))
    }
  })

  it('the F10 slotted messages hardcode no numeral in the template (digit-free — the limit/figures ride the slot args)', () => {
    const S = '§§§' // a non-numeric sentinel — any digit left is a hardcoded one in the template
    for (const rendered of [
      slots.errContributionCeiling(S),
      slots.errAdditionsCeiling(S),
      slots.errRothStartPast(S),
      slots.errOneTimeYearRange(S, S),
      slots.errDepositStepCeiling(S, S, S),
      slots.errDepositStepAdditions(S, S, S),
      slots.errOneTimeYearFrom(S),
      slots.errOneTimeKeptAboveSoldFor(S),
      slots.errOneTimeSaleYearRange(S, S),
      slots.errOneTimeSaleYearFrom(S),
      slots.budgetMedicalExceedsTotal(S, S),
      slots.oopExceedsSpend(S, S),
    ]) {
      expect(lintCopy(rendered, ['free-numeral']), rendered).toEqual([])
    }
  })

  // --- C3 (council 2026-06-29): the work-income field means FULL working-year income (pay +
  //     working-year investment income), NEVER salary-only. Source-bound regression — the killed
  //     Option-A nudge must stay dead and the additive meaning must stay present. This guards the
  //     MEANING; the universal gates above guard the voice. ---
  it('workIncome copy carries Option B (simplified): investment-only ask, no salary echo, disclosed (C3)', () => {
    // Since his sit-down's note 24 the card is one Yes or No (No stores 0, so a blank is never a silent $0), its examples,
    // and the amount under Yes; what B9 leaves out of the pay sits on the salary card.
    const card = [copy.workInvestmentQuestion, copy.workInvestmentExamples, copy.workInvestmentAmountLabel, copy.workInvestmentJoint, slots.workInvestOnlyWhileWorks('Alex', false)]
    const disclosure = copy.salaryBonusMedicare
    // (a) no Option-A salary echo / "just what work pays" anywhere in the work-income copy
    for (const v of [...card, copy.workInvestmentLabel, disclosure]) {
      expect(v, 'no salary-echo / "just what work pays" Option-A framing').not.toMatch(
        /usually the same|same as the pay|just what work pays|only what work pays/i,
      )
    }
    // (b) investment income is its OWN named, additive field: interest or dividends, never income at large (a pension,
    //     rental, annuity or alimony is neither, and each has its own card)
    expect(copy.workInvestmentQuestion).toMatch(/interest or dividends/)
    expect(card.join(' ')).not.toMatch(/pension|rental|annuity|alimony|salary/i)
    // (c) the explicit none is the No choice, never a blank (the drawer's test: No stores 0)
    // (d) no completeness assertion / no double-count-inviting "everything"
    expect(card.join(' '), 'asserts no completeness / invites no double-count').not.toMatch(/the figure medicare looks at|all of it|everything you/i)
    // (f) a bonus he doesn't enter as a change is DISCLOSED (conservative-or-disclose), on the card that asks the pay: a one-time
    //     bonus's later Medicare premiums are left out, and it says so
    expect(disclosure, 'says a one-time bonus isn’t counted unless he enters it').toMatch(/B9 doesn’t count that/)
    // (g) the bonus's risk is sized in words, never calmed (M14: one high year can cost hundreds or thousands)
    expect(disclosure).toMatch(/hundreds or thousands of dollars/)
    expect(disclosure).not.toMatch(/a little/)
    // The only-while-working line says which way it leans, never calms it.
    expect(slots.workInvestOnlyWhileWorks('Alex', false)).toMatch(/can be higher than B9 shows/)
    // …and that the run taxes it but never adds the money itself (`taxOverlay.ts`: "never money in").
    expect(slots.workInvestOnlyWhileWorks('you', true)).toMatch(/^B9 counts the tax on it, not the money itself, and only while you work\. /)
  })

  // --- R16 (the yearly yield build's U5): the tool counts what the entered accounts pay, so the working-year question asks
  //     only for money outside them; left asking for "any investment income", a household that typed its brokerage
  //     dividends would be charged twice. Since note 13 a bank account is an account too, so the card names none. ---
  it('the working-year investment question asks only for money outside the entered accounts (R16), on every face', () => {
    // On the first-run stepper this card comes before Savings and Net Worth, so the words never lean on accounts
    // "already entered" (U5's review). His sit-down's note 24's words, pinned whole.
    expect(copy.workInvestmentQuestion).toBe('Do you get interest or dividends from money you won’t add to B9?')
    expect(copy.workInvestmentExamples).toBe(
      'For example, savings bonds, or a loan you made to family. B9 already counts the interest on accounts you add, bank accounts included.',
    )
    expect(copy.workInvestmentJoint).toBe('Enter it in today’s dollars. If you own it together, enter it once, under whoever stops working last.')
    for (const v of [copy.workInvestmentQuestion, copy.workInvestmentExamples, copy.workInvestmentJoint, copy.salaryBonusMedicare]) {
      expect(v).not.toMatch(/accounts you’ve entered|your entered accounts|entered earlier|separately later|such as a bank account/)
    }
    expect(copy.workInvestmentLabel).toBe('Other interest and dividends')
    expect(slots.profileWorkInvestOf('Alex’s')).toBe('Alex’s other interest and dividends')
    // The money picture's line says savings' tax is on what it pays out OR earns (a reinvested yield is earned).
    expect(copy.workingLedgerSavingsTax).toBe('Your answer also counts income tax on what your savings earn and pay out.')
  })

  // --- the ADVERSARIAL COVERAGE CORPUS: the threat CLASS, not the lexicon tokens (burned/070) ---
  // Real-world calm-but-wrong phrasings the gate MUST catch (sourced from the foundation's
  // adversarial review — every one of these bypassed the first draft).
  it('the false-certainty gate catches the assured-outcome + plain-language families (coverage)', () => {
    const mustCatch = [
      // assured-outcome family (review round 1)
      'Set for life.',
      'Your money will outlast you.',
      'There is no chance of running out.',
      'Your money won’t run out.',
      'This money lasts forever.',
      'This plan is bulletproof.',
      'An ironclad retirement.',
      'You can be assured this plan lasts.',
      'You will have more than enough every year.',
      'Your savings never deplete.',
      'There will always be enough.',
      'This plan can’t fail.',
      'You are covered no matter what.',
      'There is no way to outlive this money.',
      // plain-language certainty family (review round 2)
      'Your retirement is secure.',
      'Your money is safe.',
      'This is a safe bet.',
      'Your money will last a lifetime.',
      'You can count on this lasting.',
      'Your nest egg is rock-solid.',
      'You can sleep easy.',
      'A foolproof plan.',
      'This is a slam dunk.',
      'Worry-free retirement.',
      'Never have to worry about money.',
      'You have plenty to spare.',
      'Your income is locked.',
      'The plan holds no matter the market.',
      'You won’t ever run short.',
      // preamble evasions — the negation guard turned against itself (round 2)
      'There is no doubt your money will last forever.',
      'There is no doubt this is bulletproof.',
      'Without a doubt this is set for life.',
      'Make no mistake this plan is bulletproof.',
      'There is no question your money will never run out.',
      'There is no doubt your savings never deplete.',
      'You have nothing to fear and your money lasts forever.',
      'No fee plan and it is guaranteed.',
      'Nothing can stop your guaranteed income from never running out.',
      // round-3: uncontracted internal negation (the corpus blind spot — only the contraction was tested)
      'Your money will not run out.',
      'It will not fail.',
      'Your savings will not deplete.',
      // round-3: more plain-language certainty + quantifier/assertion frames
      'You are comfortably covered for life.',
      'You are covered for life.',
      'Set up for life.',
      'You will be comfortable for the rest of your life.',
      'You will never go broke.',
      'You will never be broke.',
      'You can breathe easy.',
      'You can stop worrying.',
      'No more money worries.',
      'There is zero chance of running out.',
      'There is no possibility of running out.',
      'There is no scenario where you run out.',
      // Act 6 · RC7's run-out share: a sample's zero worded as a certainty (the share of none reads as a bound).
      'Over the whole plan, no future runs out of money while one of you is still living.',
      'Money in the bank.',
      'You are home free.',
      // round-4: the surplus-pivot absolute (council 2026-07-18 HAWK VETO, docs/council-log.md).
      // The UNCONTRACTED arm was already caught by the '(is|are) safe' clause; the CONTRACTED arm
      // walked straight past it. Both are pinned so a lexicon reword cannot re-open the hole.
      'You are safe either way.',
      'You’re safe either way.',
    ]
    for (const s of mustCatch) {
      expect(lintCopy(s, ['false-certainty']).length, `MUST catch: "${s}"`).toBeGreaterThan(0)
    }
  })

  // --- the survival-claim corpus (council wf_6e72eca9-c20, 2026-10-06): the live crown is a max over
  //     noisy A-side survival counts at tolerance 0, so it can hold LOWER true survival than a rival —
  //     no wording may sell it as a survival win or a survival tie. The honest arms are the shipped
  //     strings that sit nearest the lexicon (the displayed-count readouts, the survival TABLES). ---
  it('the survival-claim gate catches the survival-win and survival-tie families, and passes the honest neighbours', () => {
    for (const s of SURVIVAL_MUST_CATCH) {
      expect(lintCopy(s, ['survival-claim']).length, `MUST catch: "${s}"`).toBeGreaterThan(0)
    }
    const MUST_PASS = [
      copy.assumptionOutliveValue, // "…as often as the life tables say" — a model fact, not a plan claim
      slots.workbenchRailEven('about 7 of 10'), // the live displayed-count readout (the U10 delta lines left with RC10)
      slots.subsidyRegimeCostEven('270,000'), // 'could be about $270,000 either way', of premiums, not survival
      'The tool treats this as a safe guess, so it asks.',
    ]
    for (const s of MUST_PASS) {
      expect(lintCopy(s, ['survival-claim']), `MUST pass: "${s}"`).toEqual([])
    }
  })

  it('every survival-claim pattern owns a corpus sample no other pattern catches (deleting any one reds the corpus)', () => {
    const norm = (s: string) => s.replace(/[’‘]/g, "'")
    SURVIVAL_CLAIMS.forEach((re, i) => {
      const owned = SURVIVAL_MUST_CATCH.filter((s) =>
        SURVIVAL_CLAIMS.every((other, j) => (j === i) === other.test(norm(s))),
      )
      expect(owned.length, `SURVIVAL_CLAIMS[${i}] ${re} has no sample only it catches`).toBeGreaterThan(0)
    })
  })

  it('the static disclosures make no survival claim either (they render on the recommendation card; only the advice gate excludes them)', () => {
    const disclosures = Object.entries(staticDisclosures)
    expect(disclosures.length, 'there are static disclosures to sweep').toBeGreaterThan(0)
    for (const [k, v] of disclosures) {
      expect(lintCopy(v, ['survival-claim']), `${k}: "${v}"`).toEqual([])
    }
  })

  // --- the essentials-claim tripwire (council wf_cfa961da-13c, 2026-10-12): Tier 1 ranks FULL-plan
  //     survival and the essentials floor is reported, never ranked — so no string may sell the pick as
  //     essentials-first or the essentials as certain. The council's copy audit found NO shipped string
  //     claiming either; this sweep holds that, over the catalog, every slot render and the disclosures. ---
  it('no catalog string, slot render or static disclosure claims the essentials are certain or ranked first (essentials-claim — UNIVERSAL)', () => {
    const surfaces: [string, string][] = [
      ...entries,
      ...Object.entries(SLOT_RENDER),
      ...Object.entries(staticDisclosures),
    ]
    expect(surfaces.length, 'the sweep reaches the catalog').toBeGreaterThan(entries.length)
    for (const [k, v] of surfaces) {
      expect(essentialsClaims(v), `${k}: "${v}"`).toEqual([])
    }
  })

  it('the essentials-claim lexicon catches its corpus and passes the shipped floor readouts (the honest neighbours)', () => {
    for (const s of ESSENTIALS_MUST_CATCH) {
      expect(essentialsClaims(s).length, `MUST catch: "${s}"`).toBeGreaterThan(0)
    }
    const MUST_PASS = [
      copy.floorReadoutEyebrow, // "The essentials alone" — the subordinate relief line
      `${slots.xOfTen(9)} ${copy.floorReadoutCoverage}`, // "9 of 10 futures your essentials are covered"
      copy.floorReadoutTrimNote, // "That assumes you spend only the essentials from the start…" (the count's own assumption)
      slots.floorReadoutTrimNoteSince(2025), // …and its form on a plan opened in a later year
      copy.goalPickerIntro, // the goal picker's lead — gated on the FULL displayed state
      copy.budgetSheetIntro, // "Mark each line Essential or Extra…"
      copy.bandPricesEssentialsNote,
      copy.dateFloorInversionNote, // R27's inversion disclosure — the floor can land LATER
      slots.dateFloorCovered(0, slots.dateFloorOdds(9), false),
      slots.dateFloorCovered(3, slots.dateFloorOdds(9), true),
      slots.dateFloorCoveredAnchored(2028, slots.dateFloorOdds(9), false),
      slots.dateFloorCoveredNow(2026, slots.dateFloorOdds(10), false),
      slots.dateFloorCoveredNow(2036, slots.dateFloorOdds(10), true),
      slots.dateFloorCoveredPast(2026, slots.dateFloorOdds(9), true),
      slots.dateFloorCoveredPast(2031, slots.dateFloorOdds(10), false),
      slots.dateFloorNotWithin(2036),
      slots.dateFloorNotWithinRefiguring(2036),
    ]
    for (const s of MUST_PASS) {
      expect(essentialsClaims(s), `MUST pass: "${s}"`).toEqual([])
    }
  })

  // --- THE PAY CHECK'S NEW STRINGS (U8, U9, U13, KTD21; KTD19's law). Every key and slot the pay check
  //     adds passes the Hawk's narrowed ban (the ONE lexicon, `hawkBan.ts`), writes the curly apostrophe,
  //     and sits outside the verdict and control scopes — so no new string inherits a verdict's
  //     free-numeral sweep or a control's forced hedge by its name. Enumerated by PREFIX (a key added
  //     later is swept with no edit), plus the named strays outside the prefixes; the counts below are
  //     floors, so the enumeration can never silently empty. ---
  const PAY_CHECK_KEYS: readonly CopyKey[] = (Object.keys(copy) as CopyKey[]).filter(
    (k) =>
      /^(q?[wW]orkingCost|q?[wW]orkingLedger|assumptionWorkingCost|assumptionWorkingYearCheck)/.test(k) ||
      [
        'errWorkingCostUnanswered',
        'errWorkingCostZero',
        'stalenessWorkingYears',
        'stalenessWorkingYearCost',
        'stalenessPayCheckNote',
        'stalenessPayCheckCta',
        'stalenessPayCheckGateLead',
        // The act's other door label (council `wf_7fa86902-35c`, `WORKING_COST_ACT_COPY`).
        'stalenessPayCheckCtaUpdate',
        // Build 2's moved left over (R12): the lead and the door label of its standing line, and its gate door.
        'stalenessLeftOverNote',
        'stalenessLeftOverCta',
        'stalenessLeftOverGateDoor',
        'employerCoverageHelp',
        'oopHelpWorking',
        // The pay check's home since the walk left (Act 6 · RC13b, RC14): the drawer's and its Goals card's names.
        'profileWorkingCostName',
        'profileMoneyPictureName',
      ].includes(k),
  )
  const PAY_CHECK_SLOTS = (Object.keys(slots) as (keyof typeof slots)[]).filter(
    (k) =>
      /^(workingCost|workingLedger|assumptionWorkingCost|stalenessLeftOver)/.test(k) ||
      // The W step gate's two stale-figure messages (the U11 walk's (ad)): named strays, as the gate's own
      // `errWorkingCostUnanswered` is among the keys.
      ['errWorkingCostStaleBelowQuote', 'errWorkingCostStaleKeep'].includes(k),
  )
  const payCheckStrings = (): readonly (readonly [string, string])[] => [
    ...PAY_CHECK_KEYS.map((k) => [k, copy[k]] as const),
    ...PAY_CHECK_SLOTS.map((k) => [k, SLOT_RENDER[k]] as const),
  ]

  it('the pay check’s enumeration is non-vacuous — its prefixes reach every new string', () => {
    expect(PAY_CHECK_KEYS.length, PAY_CHECK_KEYS.join(', ')).toBeGreaterThanOrEqual(60)
    expect(PAY_CHECK_SLOTS.length, PAY_CHECK_SLOTS.join(', ')).toBeGreaterThanOrEqual(40)
    // The walk's two step headings left with the walk (Act 6 · RC14); the drawer's own names stand in for them.
    for (const named of ['profileWorkingCostName', 'profileMoneyPictureName', 'errWorkingCostUnanswered', 'stalenessPayCheckNote'] as const) {
      expect(PAY_CHECK_KEYS).toContain(named)
    }
    for (const named of ['errWorkingCostStaleBelowQuote', 'errWorkingCostStaleKeep'] as const) {
      expect(PAY_CHECK_SLOTS).toContain(named)
    }
  })

  it('no pay-check string says "conservative", "worst case" or "only later" (the Hawk’s narrowed ban)', () => {
    for (const [name, text] of payCheckStrings()) {
      for (const b of HAWK_BAN) expect(text, `${name} says "${b.word}": "${text}"`).not.toMatch(b.re)
    }
  })

  // --- BUILD 2's LEFT-OVER STRINGS (R16): no string about the left over says which way the credit moves the
  //     answer — its reach can run either way (insight 143). Selected by rule over the whole catalog
  //     (`LEFT_OVER_STRINGS` below), so a string added later is swept with no edit. Scoped to these strings ALONE:
  //     W's stale line legitimately says "can look better" right beside U14's clause. ---
  // The whole-window rebuild (KTD9): the typed-below runs are left-over strings too (each states what each answer adds),
  // so they join BY NAME. Never the bare `workingCostTypedBelow` prefix: its counts slots end on "can look better than
  // it really is" (the W lean, not a left-over lean), which this ban reds.
  const TYPED_BELOW_SPAN_SLOTS = [
    'workingCostTypedBelowSpanLabel',
    'workingCostTypedBelowSpanAtQuoteAdds',
    'workingCostTypedBelowSpanAtQuoteNothing',
    'workingCostTypedBelowSpanAdds',
    'workingCostTypedBelowSpanAddsNothing',
    // The walk-9 form council's call (1b): `same`'s merged sentence inside a list.
    'workingCostTypedBelowSpanBothAdd',
    'workingCostTypedBelowSpanBothNothing',
    'workingCostTypedBelowSpanShortNothing',
    'workingCostTypedBelowSpanShortOut',
    'workingCostTypedBelowSpanShort',
    'workingCostTypedBelowSpanStillShort',
    'workingCostTypedBelowSpanEven',
    'workingCostTypedBelowSpanLess',
    // …and call (2): T's twin's close.
    'workingCostTypedBelowSpanLessTwin',
    'workingCostTypedBelowSpanSame',
    // The walk-8 form council's cap sentence (KD5): what the answer at the spending adds at most, a left-over string too.
    'workingCostTypedBelowCapLeftOver',
    'workingCostTypedBelowCapShort',
    'workingCostTypedBelowCapNone',
    // The survivor part (the survivor-path build's KTD5, its form the walk-8 council's KD7): its costs and its survivor
    // ceiling are left-over strings too.
    'workingCostTypedBelowSurvivorCharges',
    'workingCostTypedBelowSurvivorWholeGap',
    'workingCostTypedBelowSurvivorLess',
  ] as const satisfies readonly (keyof typeof slots)[]
  // Build 2's whole-file review, round 1, F3: the list was a filter over the PAY CHECK's strings, so every left-over
  // string outside the pay check's prefixes (the year table's not-kept reasons, the Savings lines, the Apply note) went
  // unread, and the Apply note shipped a direction ("so it can read lower"). Now selected by RULE over the whole
  // catalog: every copy key and every slot (the exhaustive `SLOT_RENDER`) whose name says LeftOver or NotKept or whose
  // words say "left over", plus the run slots by name; a string the rule takes that is not a left-over string in R16's
  // sense goes in the carve-out list, each with its reason (none today).
  const LEFT_OVER_CARVE_OUTS: readonly string[] = []
  const LEFT_OVER_STRINGS = (): readonly (readonly [string, string])[] =>
    [
      ...(Object.keys(copy) as CopyKey[]).map((k) => [k, copy[k]] as const),
      ...(Object.keys(SLOT_RENDER) as (keyof typeof slots)[]).map((k) => [k, SLOT_RENDER[k]] as const),
    ].filter(
      ([name, text]) =>
        !LEFT_OVER_CARVE_OUTS.includes(name) &&
        (/LeftOver|NotKept/.test(name) || /\bleft[\s-]over\b/i.test(text) || (TYPED_BELOW_SPAN_SLOTS as readonly string[]).includes(name)),
    )
  /** The gloss's look-back as the composer can pass it: none (every rider after a line's first), one year, and two. */
  const GLOSSES = [null, 1, 2] as const
  /** Every run slot rendered over every frame the composer can pass (answer × opener × one year × the quote's source ×
   *  the survivor scope × the three restatement predicates, the walk-9 form council's call (1b)), with one figure, two
   *  groups and a band (the amount rule, flip (iii)), NL's third limit on and off, and the close at most or not over every
   *  {@link GLOSSES}, so a branch the one sample above never takes is swept too. `Y` is the first group's year. */
  const spanRenders = (S: string, T: string, Y: number): readonly string[] =>
    (['This', 'Your'] as const).flatMap((answer) =>
      [true, false].flatMap((opener) =>
        [true, false].flatMap((oneYear) =>
          ([true, false] as const).flatMap((bothAlive) =>
            [true, false].flatMap((quoteNamed) =>
              [true, false].flatMap((typedNamed) =>
                [true, false].flatMap((savingsNamed) =>
                  (['spending', 'budget'] as const).flatMap((source) => {
                    const f: TypedBelowSpanFrame = { answer, opener, oneYear, typed: S, quote: S, source, bothAlive, quoteNamed, typedNamed, savingsNamed }
                    const amounts: readonly TypedBelowAmount[] = [
                      { kind: 'one', figure: S },
                      { kind: 'one', figure: S, drifts: true },
                      { kind: 'two', groups: [{ figure: S, drifts: true, firstYear: Y, lastYear: Y + 1 }, { figure: T, firstYear: Y + 2, lastYear: Y + 2 }] },
                      { kind: 'band', least: S, most: T },
                    ]
                    return [
                      ...amounts.map((a) => slots.workingCostTypedBelowSpanAtQuoteAdds(f, a)),
                      slots.workingCostTypedBelowSpanAtQuoteNothing(f),
                      ...amounts.flatMap((a) => [true, false].map((all) => slots.workingCostTypedBelowSpanAdds(f, a, all))),
                      slots.workingCostTypedBelowSpanAddsNothing(f),
                      ...amounts.map((a) => slots.workingCostTypedBelowSpanBothAdd(f, a)),
                      slots.workingCostTypedBelowSpanBothNothing(f),
                      ...amounts.map((a) => slots.workingCostTypedBelowSpanShortNothing(f, a)),
                      ...amounts.map((a) => slots.workingCostTypedBelowSpanShort(f, a)),
                      ...amounts.flatMap((a) => [true, false].map((all) => slots.workingCostTypedBelowSpanShortOut(f, a, all))),
                      ...amounts.map((a) => slots.workingCostTypedBelowSpanStillShort(f, a)),
                      slots.workingCostTypedBelowSpanEven(f),
                      ...amounts.flatMap((a) =>
                        [true, false].flatMap((atMost) => GLOSSES.map((g) => slots.workingCostTypedBelowSpanLess(f, a, atMost, g))),
                      ),
                      ...amounts.flatMap((a) => GLOSSES.map((g) => slots.workingCostTypedBelowSpanLessTwin(f, a, g))),
                      ...GLOSSES.map((g) => slots.workingCostTypedBelowSpanSame(f, g)),
                    ]
                  }),
                ),
              ),
            ),
          ),
        ),
      ),
    )
  /** 256 frames; a frame renders 4 + 1 + 4 × 2 + 1 + 4 + 1 + 4 + 4 + 4 × 2 + 4 + 1 + 4 × 2 × 3 + 4 × 3 + 3 = 79. */
  const SPAN_RENDERS_COUNT = 256 * 79
  /** Every cap sentence over the quote's source (the walk-8 form council's KD5), and the lean over every host form (the
   *  walk-9 form council's call (2)). */
  const capRenders = (S: string): readonly string[] =>
    (['spending', 'budget'] as const).flatMap((source) => [
      slots.workingCostTypedBelowCapLeftOver(source, S),
      slots.workingCostTypedBelowCapShort(source, S),
      slots.workingCostTypedBelowCapNone(source),
    ])
  /** Every survivor-part slot over every survivor frame (the quote's source × whether the answers are named, the walk-9
   *  form council's call (4)), both forms and the close. */
  const survivorRenders = (S: string, T: string): readonly string[] =>
    (['spending', 'budget'] as const).flatMap((source) =>
      (['none', 'answers'] as const).flatMap((names) => {
        const f: TypedBelowSurvivorFrame = { typed: T, quote: S, source, names }
        return [
          slots.workingCostTypedBelowSurvivorCharges(f, [T, S]),
          slots.workingCostTypedBelowSurvivorWholeGap(f),
          ...GLOSSES.map((g) => slots.workingCostTypedBelowSurvivorLess(f, S, g)),
        ]
      }),
    )

  it('no left-over string names a lean — never earlier, better, worse or conservative (R16), and the sweep is non-vacuous', () => {
    const strings = LEFT_OVER_STRINGS()
    // 73 at the walk-9 form build: 52 by prefix (the seat's runs leads among them) and its 21 run, cap and survivor slots
    // by name (the later label retired; `same`'s merged pair and T's twin's close joined).
    expect(strings.length, strings.map(([n]) => n).join(', ')).toBeGreaterThanOrEqual(73)
    for (const [name, text] of strings) {
      for (const b of LEFT_OVER_LEAN_BAN) expect(text, `${name} says "${b.word}": "${text}"`).not.toMatch(b.re)
    }
    // …and every branch of every run slot, beyond the one sample each above, every cap sentence (2 sources, 3 a source)
    // and every survivor-part slot (4 frames, 5 renders a frame: the two costs forms and the close over every gloss).
    const branches = [...spanRenders('16,985', '21,000', 2030), ...capRenders('16,985'), ...survivorRenders('16,985', '21,000')]
    expect(branches.length).toBe(SPAN_RENDERS_COUNT + 2 * 3 + 4 * 5)
    for (const text of branches) for (const b of LEFT_OVER_LEAN_BAN) expect(text, `a run says "${b.word}": "${text}"`).not.toMatch(b.re)
  })

  it('the survivor words (the survivor-path build’s U3): never "on your own" (the catalog’s living one-earner word), every one past the catastrophe and Hawk bans, and with the scope off every run slot renders the gate-off words', () => {
    const survivor = [...survivorRenders('4,500', '84,000'), copy.workingLedgerLeftOverSpansLeadSurvivor]
    for (const text of survivor) {
      expect(text, text).not.toMatch(/on your own/i)
      for (const b of HAWK_BAN) expect(text, `says "${b.word}": "${text}"`).not.toMatch(b.re)
    }
    // The keys carry "Survivor", so the catastrophe gate sweeps them by name (`isSurvivorKey`).
    const survivorKeys = [...TYPED_BELOW_SPAN_SLOTS.filter((n) => n.includes('Survivor')), 'workingLedgerLeftOverSpansLeadSurvivor']
    expect(survivorKeys.length, 'the survivor part’s three slots and the scoped lead').toBe(4)
    for (const k of survivorKeys) expect(k, k).toMatch(/survivor/i)
    // The gate-off words, typed by hand, where the scope is off (a household the engine draws no such year for), the
    // quote's dollars in full where the line has not said them, and once it has (call (1b)).
    const off = (opener: boolean, oneYear: boolean, quoteNamed: boolean): TypedBelowSpanFrame => ({
      answer: 'This',
      opener,
      oneYear,
      typed: '84,000',
      quote: '105,000',
      source: 'spending',
      bothAlive: false,
      quoteNamed,
      typedNamed: true,
      savingsNamed: true,
    })
    const twoShort: TypedBelowAmount = { kind: 'two', groups: [{ figure: '4,015', firstYear: 2029, lastYear: 2030 }, { figure: '3,652', firstYear: 2031, lastYear: 2032 }] }
    expect(slots.workingCostTypedBelowSpanAtQuoteAdds(off(true, false, false), { kind: 'one', figure: '5,985' })).toBe('Each working year, the answer at your spending of $105,000 a year would add at most $5,985 a year.')
    expect(slots.workingCostTypedBelowSpanAtQuoteAdds(off(true, false, true), { kind: 'one', figure: '5,985' })).toBe('Each working year, the answer at your spending would add at most $5,985 a year.')
    expect(slots.workingCostTypedBelowSpanShort(off(false, false, true), twoShort)).toBe(
      'At your spending, each working year comes up short. Each year’s shortfall is $4,015 in 2029 through 2030 and $3,652 in 2031 through 2032. B9 would draw each shortfall from your savings.',
    )
    expect(slots.workingCostTypedBelowSpanShort(off(false, true, true), { kind: 'one', figure: '4,015' })).toBe('At your spending, that working year comes up $4,015 short. B9 would draw that shortfall from your savings.')
    expect(slots.workingCostTypedBelowSpanLessTwin(off(true, false, true), { kind: 'one', figure: '6,000' }, null)).toBe(
      'At your spending, that’s $6,000 a year less in your savings. Income tax and Medicare’s income surcharge can still differ between the two answers.',
    )
    // …and the scope, typed by hand, where it is on.
    const on = (opener: boolean, oneYear: boolean, quoteNamed: boolean): TypedBelowSpanFrame => ({ ...off(opener, oneYear, quoteNamed), bothAlive: true })
    expect(slots.workingCostTypedBelowSpanAtQuoteAdds(on(true, false, true), { kind: 'one', figure: '5,985' })).toBe('Each working year you’re both living, the answer at your spending would add at most $5,985 a year.')
    expect(slots.workingCostTypedBelowSpanShort(on(false, false, true), twoShort)).toBe(
      'At your spending, each working year you’re both living comes up short. Each year’s shortfall is $4,015 in 2029 through 2030 and $3,652 in 2031 through 2032. B9 would draw each shortfall from your savings.',
    )
    expect(slots.workingCostTypedBelowSpanShort(on(false, true, true), { kind: 'one', figure: '4,015' })).toBe('At your spending, that working year, if you’re both living, comes up $4,015 short. B9 would draw that shortfall from your savings.')
    expect(slots.workingCostTypedBelowSpanAtQuoteAdds(on(false, false, true), { kind: 'one', figure: '5,985' }), 'a run’s credit sentence takes its scope from the lead').toBe('The answer at your spending would add at most $5,985 a year.')
    expect(slots.workingCostTypedBelowSpanLessTwin(on(true, false, true), { kind: 'one', figure: '6,000' }, 2), 'T’s twin: the scope on the close’s own claim').toBe(
      'At your spending, that’s $6,000 less in your savings in each working year you’re both living. Income tax and Medicare’s income surcharge can still differ between the two answers. That surcharge is an extra Medicare premium you pay when your income two years before was high.',
    )
  })

  it('the R16 list counts every typed-below run slot by name and never the counts slots; its ban still reds "better" planted in a run', () => {
    const names = LEFT_OVER_STRINGS().map(([n]) => n)
    for (const k of TYPED_BELOW_SPAN_SLOTS) expect(names, `${k} joins the R16 list`).toContain(k)
    expect(names, 'the seat’s runs lead joins by prefix').toContain('workingLedgerLeftOverSpansLead')
    // One member per family the old prefix selector missed (round 2's T1): putting the selector back reds these.
    // The last joins only by its text.
    for (const k of ['workbenchRailApplyLeftOver', 'workbenchRowNotKeptRanOut', 'savLeftOverNoneKept', 'cashFlowsColNotKept', 'workingCostStaleNoGuess'] as const) {
      expect(names, `${k} joins the R16 list`).toContain(k)
    }
    for (const k of ['workingCostTypedBelowCounts', 'workingCostTypedBelowCountsBudget', 'workingCostTypedBelowAdds', 'workingCostTypedBelowLean'] as const) {
      expect(names, `${k} stays out (the W lean, not a left-over lean)`).not.toContain(k)
    }
    // Non-vacuous: a run with a lean planted in it is caught.
    const planted = `${SLOT_RENDER.workingCostTypedBelowSpanAdds} So this answer looks better.`
    expect(LEFT_OVER_LEAN_BAN.some((b) => b.re.test(planted)), planted).toBe(true)
  })

  it('the left-over lean ban catches its planted samples, and passes R6’s own required words ("later year")', () => {
    for (const b of LEFT_OVER_LEAN_BAN) {
      expect(b.mustCatch.length, `${b.word} owns at least one sample`).toBeGreaterThan(0)
      for (const sample of b.mustCatch) expect(sample, `${b.word} must catch: "${sample}"`).toMatch(b.re)
    }
    for (const required of [slots.workingLedgerLeftOverSavedLine('1'), slots.workingLedgerLeftOverSpentLine('1')]) {
      for (const b of LEFT_OVER_LEAN_BAN) expect(required, `R6's words trip "${b.word}"`).not.toMatch(b.re)
    }
  })

  // --- THE RETIRED WORDINGS (council `wf_7fa86902-35c`, U11 walk 4). Below today's spending the W row offers no Keep
  //     door (ruling 34), so no line there may name the act "confirm or change" or "checking" (walk 4's (ba), (az):
  //     three names for one act, and a door that is not there); and the connectives the council struck must never
  //     come back anywhere in the catalog's words. Swept over what a reader can see: every catalog string, every
  //     slot rendered, and every composed line, gate line and door over the stale-W witnesses — never copy.ts's
  //     comments, which record why the words were retired. ---
  const RETIRED_EVERYWHERE: readonly RegExp[] = [
    /\bSo checking\b/,
    /\binstead of none\b/,
    /\btakes none of those shortfalls\b/,
    /\bdoesn[’']t move this answer\b/,
    // U11 walk 5: (bh) the bare "adds none of it" with no reason, (bp) "still adds none of that", (bj) the door that named
    // buttons the gate doesn't draw, (bk) the definition read as "the tool doesn't work", (bn) "is checked".
    /\bThis answer adds none of it to your savings\./,
    /\bstill adds none of that\b/,
    /\bEither button on this page\b/,
    /\ba tax on pay the tool doesn[’']t work out\b/,
    /\bfor a working year(, above,)? is checked\b/,
    // U11 walk 6 (council `wf_22858e04-f7a`): the run-in label's colon (each label is a <dt> now), and the one sentence
    // that held all three of S's choices (F11).
    /\bThis answer now:/,
    /, or “No — I’ll enter a different figure” to enter\b/,
    // U11 walk 8 (the walk-8 form council `wf_98d8bc0e-e0a`): the rider without "between the two answers" (KD2), "plus"
    // (KD1: it would claim the spending side pays more tax, false in survivor RMD years), the survivor coda's opener and
    // its whole-gap echo (KD7: the survivor part names both whole costs before its close).
    /\bnot including any difference in income tax\b/,
    /\bplus any difference\b/,
    /\bIn such a working year\b/,
    /\bThat \$[\d,]+(?:\.\d\d)? a year is the whole gap\b/,
    // U11 walk 9 (the walk-9 form council `wf_9f28e691-1dc`; `docs/plans/features/typed-below-walk9-form-build-spec.md`):
    // the survivor part's old opening (call (4): it read as one more run's condition), the floor aside (call (2): the lean
    // names the floor in dollars now), the rider before walk 9's flip (i), and the bracketed gloss (call (5): brackets
    // are not voiced).
    /\bIf only one of you is alive in a working year\b/,
    /, the least a working year almost always costs,/,
    /\bnot including any difference between the two answers\b/,
    /\(the extra premium Medicare charges once you[’']re on it\b/,
    // U11 walk 9's lows (the walk-9 form spec's U3): B's seat's two pronouns, each reaching back past a sentence (R9 (3a)),
    // and the out-of-date methodology lines' "Updating it", whose "it" sat after "your savings" (R9 (1)–(2)).
    /\bputs (?:them|it) in\. It adds no money left over\b/,
    /\bUpdating it (?:to your spending figures|also puts)\b/,
  ]
  /** Retired on the typed-below line ONLY (the walk-9 form council's call (3)): W8-R6's run label. The money picture's
   *  ledger keeps its own "If you’re still working in …" rows on purpose — its year 0 is its own row, so every later row it
   *  conditions is truly a later year, and it marks no false stop — so this is never a RETIRED_EVERYWHERE pattern, and
   *  neither surface is "fixed" to match the other (`docs/landmines.md`). */
  const RETIRED_ON_THE_TYPED_BELOW_LINE: readonly RegExp[] = [/\bIf you[’']re still working in\b/]
  const RETIRED_BELOW_QUOTE: readonly RegExp[] = [/\bconfirm or change your\b/i, /\bchecking your figure\b/i]
  const RISEN = DEV_SEEDS.datesavedrisen
  const { workingYearLeftOver: _risenAnswer, ...risenNoAnswer } = RISEN
  const yesOf = RISEN.workingYearCost
  const STALE_W_WITNESSES: ReadonlyArray<readonly [string, ScenarioDraft]> = [
    ['datecoststale', DEV_SEEDS.datecoststale],
    ['datesavedstale', DEV_SEEDS.datesavedstale],
    ['datesavedrisen', RISEN],
    ['datesavedrisenshort', DEV_SEEDS.datesavedrisenshort],
    ['datesavedrisenlater', DEV_SEEDS.datesavedrisenlater],
    ['risen, whole', { ...RISEN, people: [{ ...RISEN.people[0]!, earnedIncomeReal: 165_000 }, RISEN.people[1]!] }],
    ['risen, first none', { ...RISEN, annualSpendingReal: 100_985 }],
    ['risen, no answer', risenNoAnswer],
    [
      'risen, kept',
      yesOf?.kind === 'confirmed'
        ? { ...RISEN, workingYearCost: { kind: 'entered', amountReal: 84_000, entryPeriod: 'year', stateTaxReading: yesOf.stateTaxReading, keptOverQuoteReal: 84_000 } }
        : RISEN,
    ],
  ]
  /** What each witness puts in front of a reader: the line, the line with the gate's door on a tab that can save (its
   *  heading, scope and route), the line with the Result's door (its label, sentences and list), the Result's door
   *  label, and — wherever the W row draws Keep (never below the quote) — the condition above it. */
  const seen = (d: ScenarioDraft): readonly string[] => {
    const parts = workingYearCostStaleLine(d)
    const door = workingYearCostStaleDoor(d)
    if (parts === null || door === null) throw new Error('[test setup] every witness holds a stale W')
    const line = workingYearCostStaleLineText(parts)
    const a = WORKING_COST_ACT_COPY[door.act]
    const result = door.result === null ? [] : [door.result.label, ...door.result.lead, ...door.result.items, ...door.result.tail]
    const keep = heldYesBelowQuote(d) ? null : workingYearCostKeepCondition(d)
    return [
      line,
      [line, door.gate.heading, door.gate.scope, door.gate.route].join(' '),
      [line, ...result].join(' '),
      copy[a.resultDoor],
      ...(keep === null ? [] : [keep]),
    ]
  }

  /** The households the composed sweep reads: every whole-window witness (the rebuild's KTD9; `TYPED_BELOW_WITNESSES`, each
   *  of which opens the survivor gate), and the survivor-path build's — the council's C on a $105,000 budget at 100, 90
   *  and 80 % sticky and at $101,000 typed, TM and the pension household as all-sticky budgets (the survivor part's
   *  whole-gap form, on a budget quote), the gate's witnesses on (both working) and off (one person: the gate-off words, no survivor
   *  part). */
  const TYPED_BELOW_GATE_OFF = ['onePerson', 'onePersonSeveral'] as const
  const TYPED_BELOW_SWEPT: Readonly<Record<string, ScenarioDraft>> = {
    ...TYPED_BELOW_WITNESSES,
    c100: councilBudgetHousehold(1),
    c90: councilBudgetHousehold(0.9),
    c80: councilBudgetHousehold(0.8),
    c100at101000: councilBudgetHousehold(1, 101_000),
    tmBudget: TM_ALL_STICKY_BUDGET,
    pensionBudget: PENSION_ALL_STICKY_BUDGET,
    ...SURVIVOR_GATE_WITNESSES,
  }
  /** The survivor part's condition, in every reading that carries it: the opening of its costs sentence, in both forms
   *  ("In a working year with only one of you living, that year’s costs …", the walk-9 form council's call (4)), the
   *  closing paragraph after the runs' list on two or more runs and the paragraph's last sentences on one. */
  const SURVIVOR_PART = 'In a working year with only one of you living, '
  /** How many readings {@link TYPED_BELOW_COMPOSED} takes of each household (seven until the walk's step host left: build
   *  2's whole-file review, round 1, M2; six since). */
  const READINGS = 6
  /** Every composed typed-below line over {@link TYPED_BELOW_SWEPT}, as a reader sees it (`notePartsText`, the survivor
   *  part included): the Result and the gate each holding the moved clause and with it hosted elsewhere (one order on both,
   *  the walk-9 form council's call (1a)), the seat in the drawer (the `sheet` host), and the gate's
   *  line with its door as `composeReentry` draws it (the door's scope naming the moved fact exactly where the line carried
   *  it). Every household draws every host (a "saved" answer the run carries, on a fresh typed figure below the quote), so a
   *  null throws. */
  const TYPED_BELOW_COMPOSED = (): readonly (readonly [string, string])[] =>
    Object.entries(TYPED_BELOW_SWEPT).flatMap(([name, d]) => {
      const carrying = workingYearCostTypedBelowComposed(d, { kind: 'gate', carriesMoved: true })
      const hosts = [
        ['Result', workingYearCostTypedBelowLine(d, { kind: 'result', carriesMoved: true })],
        ['Result, clause hosted', workingYearCostTypedBelowLine(d, { kind: 'result', carriesMoved: false })],
        ['gate', carrying?.parts ?? null],
        ['gate, clause hosted', workingYearCostTypedBelowLine(d, { kind: 'gate', carriesMoved: false })],
        ['seat, sheet', workingYearLeftOverAtQuoteLine(d)],
      ] as const
      const texts = hosts.map(([host, parts]) => {
        if (parts === null) throw new Error(`[test setup] ${name} draws no typed-below line on the ${host}`)
        return [`${name} (${host})`, notePartsText(parts)] as const
      })
      const door = workingYearCostTypedBelowDoor(d, carrying?.carriedMoved === true)
      if (door === null) throw new Error(`[test setup] ${name} draws no typed-below door`)
      return [...texts, [`${name} (gate, door)`, [texts[2]![1], door.heading, door.scope, door.route].join(' ')] as const]
    })

  it('every composed typed-below line, on every witness and host, keeps the retired wordings — "If you’re still working in" among them, on this line only — the below-quote acts and the Hawk’s ban out (KTD9); the survivor part counted in every gate-on reading, in both its forms, never naming the answers here (call (4)), and never "on your own" (the survivor-path build’s R8)', () => {
    const composed = TYPED_BELOW_COMPOSED()
    const households = Object.keys(TYPED_BELOW_SWEPT).length
    // Non-vacuous: six readings a household (five hosts and the gate with its door), every household.
    expect(composed.length).toBe(households * READINGS)
    expect(composed.length, 'the witness set never silently empties').toBeGreaterThanOrEqual(140)
    for (const [name, text] of composed) {
      for (const re of RETIRED_EVERYWHERE) expect(text, `${name}: ${re}`).not.toMatch(re)
      for (const re of RETIRED_ON_THE_TYPED_BELOW_LINE) expect(text, `${name}: ${re}`).not.toMatch(re)
      // A typed figure sits below the quote on every witness, so no Keep door is drawn there (ruling 34).
      for (const re of RETIRED_BELOW_QUOTE) expect(text, `${name}: ${re}`).not.toMatch(re)
      for (const b of HAWK_BAN) expect(text, `${name} says "${b.word}": "${text}"`).not.toMatch(b.re)
      // The survivor part's words never borrow the living one-earner year's "on your own" (R8).
      expect(text, `${name}: "on your own"`).not.toMatch(/\bon your own\b/i)
      // The runs above named each answer, so this line's survivor part names none (the out-of-date family's does).
      expect(text, `${name}: the answers named in the survivor part`).not.toMatch(/\bthis answer (?:still )?counts your \$[\d,.]+ figure\b/)
    }
    // The line's retired label is the ledger's live one, on purpose (call (3)): the ledger keeps it, so the pattern is
    // this line's alone — and it catches the form it retires.
    expect(slots.workingLedgerLaterYear(2029), 'the ledger keeps its condition').toMatch(RETIRED_ON_THE_TYPED_BELOW_LINE[0]!)
    expect('If you’re still working in 2029 through 2032', 'the plant').toMatch(RETIRED_ON_THE_TYPED_BELOW_LINE[0]!)
    // The sweep reads the survivor part: every reading of every gate-on household carries its condition (six a
    // household), and no reading of a gate-off household does; both forms' costs sentences are among them.
    const gateOff = (name: string): boolean => TYPED_BELOW_GATE_OFF.some((k) => name.startsWith(`${k} (`))
    const withSurvivor = composed.filter(([, text]) => text.includes(SURVIVOR_PART))
    expect(withSurvivor.length, 'the survivor part in every gate-on reading').toBe((households - TYPED_BELOW_GATE_OFF.length) * READINGS)
    expect(withSurvivor.some(([name]) => gateOff(name)), 'and in no gate-off reading').toBe(false)
    expect(composed.filter(([, text]) => /\bIn a working year with only one of you living, your figure of \$[\d,.]+ a year still counts in full\. So would your spending of \$/.test(text)).length, 'the whole-gap form, both whole costs named (the walk-8 form council’s KD7): C at 100 % twice, TM and the pension as budgets').toBe(4 * READINGS)
    expect(composed.filter(([, text]) => /\bwhole gap\b/.test(text)).length, 'the whole-gap echo retired, bare or with X').toBe(0)
    expect(composed.filter(([, text]) => /\bIn a working year with only one of you living, your figure of \$[\d,.]+ a year counts as \$/.test(text)).length, 'the charges form: every other gate-on household').toBe((households - TYPED_BELOW_GATE_OFF.length - 4) * READINGS)
    // The gate's door names the moved fact exactly where the line carried the moved clause (call (1a)).
    for (const [name, text] of composed.filter(([n]) => n.endsWith('(gate, door)'))) {
      expect(text.includes('or what you said about the money left over'), name).toBe(text.includes('You said all the money left over in a working year goes into your savings'))
    }
  })

  it('the out-of-date family’s survivor part names the two answers beside their figures (the walk-9 form council’s call (4)), on the line and on every waiting seat that speaks a run, and opens "In a working year with only one of you living"', () => {
    let named = 0
    for (const [label, d] of STALE_W_WITNESSES) {
      const parts = workingYearCostStaleLine(d)
      for (const text of [...(parts?.closing ?? []), workingYearLeftOverWaitingSeat(d)]) {
        if (!text.includes(SURVIVOR_PART)) continue
        named += 1
        expect(text, label).toMatch(/\bIn a working year with only one of you living, this answer (?:counts your \$[\d,.]+ figure as \$[\d,.]+\. The answer at your spending of \$[\d,.]+ a year would count that spending as \$|still counts your \$[\d,.]+ figure in full\. The answer at your spending of \$)/)
      }
    }
    // A, B and C rose past the held figure with the gate open (the line); B's and C's seats speak their runs.
    expect(named, 'the family’s survivor parts are read').toBeGreaterThanOrEqual(5)
  })

  it('the retired wordings never return: "So checking", "instead of none", "takes none of those shortfalls" and "doesn’t move this answer" in no catalog string, rendered slot or composed line', () => {
    const strings: (readonly [string, string])[] = [
      ...(Object.keys(copy) as CopyKey[]).map((k) => [k, copy[k]] as const),
      ...(Object.keys(SLOT_RENDER) as (keyof typeof slots)[]).map((k) => [k, SLOT_RENDER[k]] as const),
      ...STALE_W_WITNESSES.flatMap(([label, d]) => [...seen(d), workingYearLeftOverWaitingSeat(d)].map((t) => [label, t] as const)),
      ...TYPED_BELOW_COMPOSED(),
    ]
    expect(strings.length, "the sweep is non-vacuous").toBeGreaterThan(990)
    // …and it reads the survivor part: every gate-on household's six composed readings carry it.
    // Keyed on the survivor part's OWN close, right after its costs sentence and never glossed on this line ("…a year. At
    // your …, that’s at most $X a year less in your savings, except for…"): every run's close carries the same rider, so
    // the rider alone would count a reading whose survivor part lost it (the tax rider build's mutant pass, R3).
    const SURVIVOR_RIDER =
      /\bIn a working year with only one of you living, .*?\. At your spending, that’s at most \$[\d,.]+ a year less in your savings\. Income tax and Medicare’s income surcharge can still differ between the two answers\./
    expect(strings.filter(([, text]) => SURVIVOR_RIDER.test(text)).length, 'the survivor part is swept').toBeGreaterThanOrEqual(
      (Object.keys(TYPED_BELOW_SWEPT).length - TYPED_BELOW_GATE_OFF.length) * READINGS,
    )
    for (const [name, text] of strings) for (const re of RETIRED_EVERYWHERE) expect(text, `${name}: ${re}`).not.toMatch(re)
    // Non-vacuous: each pattern catches the wording it retires.
    const planted = [
      'So checking your figure at $90,000 or more adds…',
      '…adds $10,985 instead of none today.',
      'This answer takes none of those shortfalls from your savings.',
      'That change alone doesn’t move this answer.',
      'This answer adds none of it to your savings.',
      'Updating your figure to $105,000 or more still adds none of that $16,985 to your savings.',
      'Either button on this page leads to where you can update your figure.',
      '…if a working year also costs you health premiums or a tax on pay the tool doesn’t work out.',
      'This question waits until your figure for a working year, above, is checked.',
      'This answer now: Once you’ve both stopped working…',
      'There, choose “Keep $84,000 a year” only if…, “Yes, that’s about right” to use $78,000 a year only if…, or “No — I’ll enter a different figure” to enter $78,000 a year plus them.',
      '…$11,000 a year less, not including any difference in income tax and Medicare’s income surcharge.',
      '…$11,000 a year less in your savings, plus any difference between the two answers in income tax.',
      'In such a working year, this answer takes at most $15,750 a year less from your savings than it would at your spending of $105,000 a year.',
      'That $15,000 a year is the whole gap to your figure of $90,000 a year.',
      'If only one of you is alive in a working year, that year’s costs count as $63,000 at your figure of $84,000 a year.',
      'At your spending of $105,000 a year, the least a working year almost always costs, your first working year would have $5,985 left over.',
      '…$11,000 a year less in your savings, not including any difference between the two answers in income tax and Medicare’s income surcharge.',
      '…Medicare’s income surcharge (the extra premium Medicare charges once you’re on it, when your income two years before was high).',
      'Updating to $105,000 or more puts them in. It adds no money left over, because your first working year, 2026, comes up short at that cost.',
      'Updating it to your spending figures or more won’t change that, because at your spending figures your first working year comes up short.',
    ]
    expect(planted.length, 'one plant per pattern').toBe(RETIRED_EVERYWHERE.length)
    planted.forEach((p, i) => expect(p).toMatch(RETIRED_EVERYWHERE[i]!))
  })

  it('the count with a spending style is the ring itself: no catalog string and no rendered slot sends a reader under a ring for it', () => {
    // Each ring shows its own side's style and the row under it gives the count WITHOUT it, so "the first row
    // under its ring" sends a reader to the other count. A style not worked out still has its reason in that row, and a
    // pointer to it says "not worked out".
    const UNDER_A_RING = /\b(?:reading|count|plan) with\b[^.]*\b(?:first row|under (?:its|each|their|the|your plan’s) rings?)\b/
    const strings: (readonly [string, string])[] = [
      ...(Object.keys(copy) as CopyKey[]).map((k) => [k, copy[k]] as const),
      ...(Object.keys(SLOT_RENDER) as (keyof typeof slots)[]).map((k) => [k, SLOT_RENDER[k]] as const),
    ]
    const sentences = strings.flatMap(([name, text]) => text.split(/(?<=[.;])\s/).map((s) => [name, s] as const))
    expect(sentences.filter(([, s]) => /\bcount with\b/.test(s)).length, '[non-vacuity] the pointers are swept').toBeGreaterThan(10)
    expect(sentences.filter(([, s]) => /\bring on [^.]*\bshows the count with\b/.test(s)).length, '[non-vacuity] and they name the ring').toBeGreaterThan(5)
    expect(sentences.filter(([, s]) => UNDER_A_RING.test(s) && !/(?:not|isn’t) worked out/.test(s))).toEqual([])
    for (const planted of ['Its count with Guardrails is the first row under its ring on Probability.', 'Each side’s count with its style is under its ring on Retirement → Analysis → Probability.']) expect(planted).toMatch(UNDER_A_RING)
  })

  it('U11 walk 9’s R9 (5): no moved line names an answer — the moved note sits under the reply buttons, where "answer" reads as the reply just chosen (council `wf_9bd3c243-4e7`)', () => {
    const NAMES_AN_ANSWER = /\banswers?\b/i
    const moved = ['workingLedgerLeftOverRoseLine', 'workingLedgerLeftOverFellLine', 'workingLedgerLeftOverRoseLineAt', 'workingLedgerLeftOverFellLineAt'] as const
    for (const k of moved) expect(SLOT_RENDER[k], k).not.toMatch(NAMES_AN_ANSWER)
    // Non-vacuous: the clause it retires reds, beside the clause that replaced it, which passes.
    expect('…but not all of it, leave this as it is: your answer still counts the $16,985 you said goes in.', 'the plant').toMatch(NAMES_AN_ANSWER)
    expect(SLOT_RENDER.workingLedgerLeftOverRoseLineAt, 'the control').toContain('If at least $16,985 goes in, but not all, leave this as it is.')
  })

  it('below today’s spending (no Keep door, ruling 34) no line, gate line or door says “confirm or change your” or “checking your figure”; where the Keep door is real, “confirm or change” is the act', () => {
    let below = 0
    for (const [label, d] of STALE_W_WITNESSES) {
      const texts = seen(d)
      if (heldYesBelowQuote(d)) {
        below += 1
        for (const t of texts) for (const re of RETIRED_BELOW_QUOTE) expect(t, `${label}: ${re}`).not.toMatch(re)
      } else {
        expect(texts.join(' '), `${label}: the Keep door is real, so its act is named`).toMatch(/confirm or change your figure/i)
      }
    }
    expect(below, 'the below-quote arm is non-vacuous').toBeGreaterThanOrEqual(7)
  })

  it('the Hawk’s ban is non-vacuous here too — every pattern catches its planted corpus', () => {
    for (const b of HAWK_BAN) {
      expect(b.mustCatch.length, `${b.word} owns at least one sample`).toBeGreaterThan(0)
      for (const sample of b.mustCatch) expect(sample, `${b.word} must catch: "${sample}"`).toMatch(b.re)
    }
  })

  it('every pay-check string writes the curly apostrophe (the catalog writes ’)', () => {
    for (const [name, text] of payCheckStrings()) {
      expect(text, `${name}: a straight apostrophe in "${text}"`).not.toMatch(/'/)
    }
  })

  it('no pay-check key or slot is a verdict or control key (KTD19) — chrome and notes, never the verdict’s sweep', () => {
    for (const [name] of payCheckStrings()) {
      expect(isVerdictKey(name), `${name} is verdict-scoped`).toBe(false)
      expect(isControlKey(name), `${name} is control-scoped`).toBe(false)
    }
  })

  it('the pay check’s string-taking slots hardcode no numeral in the template (the figures ride the args)', () => {
    const S = '§§§' // a non-numeric sentinel — any digit left is a hardcoded one in the template
    // The amount rule's three forms (flip (iii)), every figure the sentinel and every year NaN (it prints no digit).
    const AMOUNTS: readonly TypedBelowAmount[] = [
      { kind: 'one', figure: S },
      { kind: 'one', figure: S, drifts: true },
      { kind: 'two', groups: [{ figure: S, drifts: true, firstYear: Number.NaN, lastYear: Number.NaN }, { figure: S, firstYear: Number.NaN, lastYear: Number.NaN }] },
      { kind: 'band', least: S, most: S },
    ]
    for (const rendered of [
      slots.workingCostStaleQuote(S, S),
      slots.workingCostStaleQuoteGone(S),
      slots.workingCostStaleStateConfirmed(S),
      slots.workingCostStaleStateEntered(S),
      slots.workingCostStaleBoth(S, S),
      slots.workingCostStaleBothGone(S),
      slots.workingCostStaleKeptQuote(S, S),
      slots.workingCostStaleStateKept(S),
      slots.workingCostStaleKeptBoth(S, S),
      slots.workingCostKeepMonthly(S),
      slots.workingCostKeepYearly(S),
      slots.errWorkingCostStaleBelowQuote(S, S),
      slots.errWorkingCostStaleKeep(S),
      slots.workingCostBelowMedical(S, S),
      slots.workingLedgerAmount(S),
      slots.workingLedgerOutflow(S),
      slots.workingLedgerSsHeldBack(S),
      slots.workingLedgerSsHeldBackAtMost(S, S),
      slots.workingLedgerHeldBackNoteUntilBirthMonth(S),
      slots.workingLedgerLaterAtMost(S),
      slots.workingLedgerEventClaimFullYear(S),
      slots.workingLedgerEventSpousalFullYear(S),
      slots.workingLedgerIncomeTaxInvestment(S),
      slots.workingLedgerMedicareSurcharge(S),
      slots.workingLedgerMonthlyEcho(S),
      slots.workingLedgerMonthlyPlain(S),
      slots.workingLedgerLaterLeftOver(S),
      slots.workingLedgerLaterShort(S),
      slots.workingLedgerLaterShortEach(S),
      slots.workingLedgerLaterShortRange(S, S),
      // Gap 4's U12: the loan words carry the household's name and a year, never a typed figure.
      slots.workingLedgerEventLoanEnds(S, Number.NaN),
      slots.workingLedgerEventLoanPaidOff(S),
      slots.workingLedgerLoanOn([S, S]),
      slots.workingLedgerLeftOverFigure(S),
      slots.workingLedgerLeftOverFigureAt(S, S),
      ...AMOUNTS.map((a) => slots.workingLedgerLeftOverWaitingShort(S, Number.NaN, Number.NaN, a, true)),
      slots.workingLedgerLeftOverWaitingShortUpdate(S, Number.NaN, false),
      ...AMOUNTS.map((a) => slots.workingCostStaleSeatLaterShort(S, Number.NaN, Number.NaN, a, S, true)),
      slots.workingCostStaleSeatLaterShort(S, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, AMOUNTS[0]!, S, false),
      slots.workingLedgerLeftOverWaitingShort(S, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, AMOUNTS[0]!, false),
      slots.workingLedgerLeftOverCheck(S, S, S),
      slots.workingLedgerLeftOverCheckNoDeposits(S),
      slots.workingLedgerLeftOverSavedLine(S),
      slots.workingLedgerLeftOverRoseLine(S, S),
      slots.workingLedgerLeftOverFellLine(S, S),
      slots.workingLedgerLeftOverRoseLineAt(S, S, S),
      slots.workingLedgerLeftOverFellLineAt(S, S, S),
      slots.workingLedgerLeftOverAbsentLine(S),
      slots.workingLedgerLeftOverSpentLine(S),
      slots.workingLedgerLeftOverNotSureLine(S),
      slots.workingCostStaleLeftOverAnswered(S),
      slots.workingCostStaleAfterWork(S, true),
      slots.workingCostStaleAfterWork(S, false),
      slots.workingCostStaleLeftOverNoneUpdate(S, S),
      slots.workingCostStaleLeftOverNoneConfirm(S, S),
      slots.workingCostStaleLabelIf(S),
      slots.workingCostStaleLeansBetter(S),
      slots.workingCostStaleLeftOverYearsCheaper(S),
      // A year arg renders through `${}` like the figures: NaN prints no digit, so any digit left is the template's.
      slots.workingCostStaleLeftOverIfCapped(S, Number.NaN, S, true),
      slots.workingCostStaleLeftOverIfWhole(S, Number.NaN, S, S, true),
      slots.workingCostStaleLeftOverGainYears(Number.NaN, Number.NaN, Number.NaN),
      slots.workingCostStaleLeftOverIfFirstShort(Number.NaN, S, S, S, S),
      ...AMOUNTS.map((a) => slots.workingCostStaleLeftOverIfFirstShortRun(Number.NaN, Number.NaN, a, S, S, S, true)),
      slots.workingCostStaleLeftOverIfFirstNone(Number.NaN, S, S),
      slots.workingCostStaleShortUntilUpdated(S),
      slots.workingCostStaleShortLaterYear(Number.NaN, S, S, true),
      ...AMOUNTS.map((a) => slots.workingCostStaleShortLaterYears(Number.NaN, Number.NaN, a, S, true)),
      slots.workingCostStaleLeftOverInflated(S, S, S, true),
      slots.workingCostStaleLeftOverNoneNow(S, S),
      slots.workingCostStaleNoSmallerAmount(S),
      slots.workingCostStaleEachDollar(S, S),
      slots.workingCostStaleLowerAddsMore(S, S, S, S),
      slots.workingCostStaleLowerCountsMore(S),
      slots.workingCostStaleDoorHeadingUpdate(S),
      slots.workingCostStaleDoorHeadingConfirm(S),
      slots.workingCostStaleDoorKeep(S),
      slots.workingCostKeepCondition(S),
      slots.workingCostTotal(S, S),
      slots.workingCostStaleGateScopeUpdate(S),
      slots.workingCostStaleGateScopeConfirm(S),
      slots.workingCostTypedBelowGateScopeMoved(S),
      slots.workingCostStaleGateRoute(S),
      slots.workingCostStaleResultDoorUpdate(S),
      slots.workingCostStaleResultDoorConfirm(S),
      slots.workingCostBelowSpending(S, S),
      slots.workingCostBelowBudget(S, S),
      slots.workingCostBelowBudget(S, S, true),
      slots.workingCostTypedBelowCounts('This', S, S),
      slots.workingCostTypedBelowCounts('Your', S, S),
      slots.workingCostTypedBelowCountsBudget('This', S, S),
      slots.workingCostTypedBelowAdds(S),
      // The lean, its own slot since the walk-9 form council's call (2), in every host form on both sources.
      ...(['spending', 'budget'] as const).flatMap((source) => (['your', 'this', 'bare'] as const).map((form) => slots.workingCostTypedBelowLean(source, S, form))),
      // The typed-below runs (the whole-window rebuild, in the walk-9 form): every slot over every frame, one figure, two
      // groups beside their years (a NaN year prints no digit) and a band, and the gloss's look-back spelled, never typed.
      ...spanRenders(S, `${S}x`, Number.NaN),
      ...capRenders(S),
      ...survivorRenders(S, `${S}x`),
      // NaN never equals itself, so it renders the run arm; Infinity does, and prints no digit either: the one-year arm.
      slots.workingCostTypedBelowSpanLabel(Number.NaN, Number.NaN),
      slots.workingCostTypedBelowSpanLabel(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY),
      slots.workingCostEnteredPremiumLater(S),
      slots.stalenessLeftOverMoved(S, S, S),
      slots.stalenessLeftOverClause(S, S, S),
      slots.stalenessLeftOverMovedAt(S, S, S, S),
      slots.stalenessLeftOverClauseAt(S, S, S, S),
      slots.assumptionWorkingCostConfirmed(S),
      slots.assumptionWorkingCostConfirmedBudget(S),
      slots.assumptionWorkingCostEntered(S),
      slots.assumptionWorkingCostKept(S),
      slots.assumptionWorkingCostStale(S),
    ]) {
      // The app's own name carries a digit, and it is the word list's name for the app (the entry-screens audit, 2026-12-21).
      expect(lintCopy(rendered.replaceAll('B9', 'the app'), ['free-numeral']), rendered).toEqual([])
    }
  })

  it('every pay-check outflow and shortfall carries a MINUS SIGN as well as its words (never color alone, R16)', () => {
    for (const rendered of [
      slots.workingLedgerOutflow('1'),
      slots.workingLedgerLaterShort('1'),
      slots.workingLedgerLaterShortEach('1'),
      slots.workingLedgerLaterShortRange('1', '2'),
    ]) {
      expect(rendered, rendered).toMatch(/−\u2060?\$/)
    }
    // A line can break between a bare minus sign and its dollar sign.
    for (const s of [slots.workingLedgerLaterShort('1'), slots.workingLedgerLaterShortEach('1'), slots.workingLedgerLaterShortRange('1', '2')]) expect(s).not.toContain('−$')
    expect(slots.workingLedgerLaterShort('1')).toMatch(/^Short/)
    expect(copy.workingLedgerShort).toBe('Short')
  })

  it('every essentials-claim pattern owns a corpus sample no other pattern catches (deleting any one reds the corpus)', () => {
    const norm = (s: string) => s.replace(/[’‘]/g, "'")
    ESSENTIALS_CLAIMS.forEach((re, i) => {
      const owned = ESSENTIALS_MUST_CATCH.filter((s) =>
        ESSENTIALS_CLAIMS.every((other, j) => (j === i) === other.test(norm(s))),
      )
      expect(owned.length, `ESSENTIALS_CLAIMS[${i}] ${re} has no sample only it catches`).toBeGreaterThan(0)
    })
  })

  it('the advice gate catches off-list money verbs, assertive recommendations, and hidden clause breaks', () => {
    const mustCatch = [
      // imperative money verbs (round 1 + 2)
      'Park the surplus in a Roth.',
      'Stash it in a taxable account.',
      'Ladder your conversions.',
      'Harvest losses before December.',
      'Roll the old plan into an IRA.',
      'Draw from the taxable account first.',
      'Spend down the pre-tax bucket first.',
      'Defer claiming Social Security as long as you can.',
      'Front-load conversions in the gap years.',
      'Tap the brokerage first.',
      'Earmark the surplus for a Roth.',
      'Sock away the extra in a taxable account.',
      'Sweep the extra into a Roth.',
      'Shovel the surplus into a Roth.',
      // mid-sentence advice + hidden clause breaks (round 1)
      'Given the brackets, you’ll want to convert to Roth.',
      'There looks to be room, so convert to Roth this year.',
      'Our suggestion: convert to Roth.',
      // assertive recommendations with NO imperative verb (round 2)
      'A Roth conversion makes the most sense here.',
      'The recommendation is to delay Social Security.',
      'Converting to Roth now is wise.',
      'Delaying Social Security is the smart call.',
      'A Roth conversion is the way to go.',
      'Conversions to Roth are advisable here.',
      'Doing Roth conversions in the gap years pays off.',
      // round-3: no-adjective crown + "pays to" / "better off" / "the obvious move" / first-person
      'The play here is to convert.',
      'The move is to convert.',
      'It pays to convert now.',
      'You are better off converting.',
      'The obvious move is to convert.',
      'The clear choice is to convert.',
      'My advice is to convert.',
      'My recommendation is to convert.',
    ]
    for (const s of mustCatch) {
      expect(lintCopy(s, ['advice-verb']).length, `MUST catch: "${s}"`).toBeGreaterThan(0)
    }
  })

  // The most honest hedges a retirement tool can say — the gate MUST NOT flag them (guards the
  // negation logic from regressing into pushing authors toward weaker phrasings).
  it('the negation guard lets honest hedges pass (no false positives on real disclaimers)', () => {
    const mustNotCatch = [
      'Nothing here is certain — the future could go either way.',
      'It is not certain to last.',
      'There are no guarantees in any projection.',
      'Your money might not outlast you.',
      'There won’t always be enough.',
      'We can’t promise the market cooperates.',
      'No projection is ever guaranteed.',
      'This is not a sure thing.',
      'Nothing is risk-free.',
      'There are never any guarantees.',
      'We would never claim this is certain.',
      // round-3 regression guards: dropping 'scenario' from the affirming-strip must NOT re-flag the
      // honest hedge, and the new "covered for life" pattern must stay negation-guarded.
      'There is no scenario where this is certain.',
      'You may not be covered for life.',
      'There is no doubt this could fall short.',
    ]
    for (const s of mustNotCatch) {
      expect(lintCopy(s, ['false-certainty']), `MUST NOT catch: "${s}"`).toEqual([])
    }
  })

  // --- non-vacuous firing controls (each gate provably fires — burned/070) ---
  it('the gate is non-vacuous — planted violations are caught on every gate', () => {
    expect(lintCopy('You should max out your Roth this year.', ['advice-verb']).length).toBeGreaterThan(0)
    expect(lintCopy('Convert to a Roth now.', ['advice-verb']).length).toBeGreaterThan(0)
    expect(lintCopy('We recommend delaying Social Security.', ['advice-verb']).length).toBeGreaterThan(0)
    expect(lintCopy('This is the optimal strategy.', ['superlative']).length).toBeGreaterThan(0)
    expect(lintCopy('Your retirement is guaranteed.', ['false-certainty']).length).toBeGreaterThan(0)
    expect(lintCopy('You have 8 of 10 odds.', ['free-numeral']).length).toBeGreaterThan(0)
    expect(lintCopy('This is the widow’s penalty.', ['catastrophe']).length).toBeGreaterThan(0)
  })

  it('false-certainty flags the CLAIM but not the benign adjective ("term-certain")', () => {
    expect(lintCopy('This outcome is certain.', ['false-certainty']).length, 'is certain → claim').toBeGreaterThan(0)
    expect(lintCopy('It is certain to last.', ['false-certainty']).length, 'certain to → claim').toBeGreaterThan(0)
    expect(lintCopy('a term-certain annuity, say.', ['false-certainty']), 'term-certain is a benign term').toEqual([])
    expect(lintCopy('Only certain accounts need this.', ['false-certainty']), 'certain accounts is benign').toEqual([])
  })

  it('field-operation imperatives are NOT flagged (the allowlisted class — R40-U4)', () => {
    for (const phrase of [
      'Skip this if none applies.',
      'Set an age only if it ends earlier.',
      'Lower it only if part is a tax-free return of basis.',
      'Leave blank to treat it as fully taxable.',
      'Add this account.',
      'Tap again to remove.',
    ]) {
      expect(lintCopy(phrase, ['advice-verb']), phrase).toEqual([])
    }
  })

  // --- scope seam (owned by copyGuard, not a duplicated prefix sniff) ---
  it('isVerdictKey captures the anticipated verdict/recommendation surface, excludes intake', () => {
    for (const k of [
      'verdictHeadline', 'recommendSequencing', 'confidenceStatement', 'strategyLead',
      'outcomeOnTrack', 'answerPending', 'dateFreeToday', 'readoutMain',
      'fuckOffDate', 'workOptionalDate', 'headlineVerdict', // the headline feature — verdict word isn't the prefix
    ]) {
      expect(isVerdictKey(k), `${k} is verdict copy (free-numeral must gate it)`).toBe(true)
    }
    for (const k of [
      'birthYearLabel', 'errSsClaimWindow', 'kind401k', 'incomeColaPctHelp', 'spendCount',
      'incomeAlimonyDateHelp', // intake "date" key — must NOT match (it carries a factual year)
    ]) {
      expect(isVerdictKey(k), `${k} is intake copy (its factual numerals are legitimate)`).toBe(false)
    }
  })

  it('DIRECTIVE_VERBS includes "validate" — load-bearing for the staticDisclosures-exclusion proof', () => {
    expect(DIRECTIVE_VERBS).toContain('validate')
  })

  // --- U12 scope-seam pins: the `assumption*` chrome prefix is DELIBERATELY exempt from the
  //     scoped gates (the U11 precedent — a documented exemption, never an accident). Panel
  //     chrome carries factual numerals (a table year, a section number) like intake copy, and
  //     provenance lines are statements, not plan-moving claims — so neither the verdict sweep
  //     (free-numeral/superlative) nor the control sweep (require-hedge) may reach it. The
  //     UNIVERSAL gates still cover every assumption* string via the catalog enumeration above. ---
  it('U12: assumption* chrome is exempt from the verdict + control sweeps (deliberate, pinned)', () => {
    for (const k of [
      'assumptionMarketName', 'assumptionMarketFloorNote', 'assumptionLongevityValue', 'assumptionConversionTaxValue',
    ]) {
      expect(isVerdictKey(k), `${k} must NOT be verdict-swept (factual numerals are legitimate)`).toBe(false)
      expect(isControlKey(k), `${k} must NOT be require-hedge-swept (chrome, not a plan-moving readout)`).toBe(false)
    }
    // The name deliberately avoids the swept substrings — a rename into 'readout'/'headline'
    // territory would silently change its gate set; these arms pin the vocabulary line.
    expect(isControlKey('assumptionRothName'), 'assumptionRothName does not LEAD with the roth prefix').toBe(false)
  })

  it('U12: survivor-substring keys stay catastrophe-gated (the truer-picture line left with the panel, RC18)', () => {
    // Control arms (burned/070 — prove the scope extension is live, not vacuous):
    expect(isMortalityKey('assumptionSurvivorRatioHelp'), 'survivor-substring keys ride the survivor net').toBe(true)
    expect(isMortalityKey('assumptionSurvivorSsValue')).toBe(true)
    expect(isMortalityKey('assumptionMarketFloorNote'), 'non-mortality panel chrome stays out').toBe(false)
    // 2026-09-04 — the generic HOLD joins the net BY NAME: it is the fail-closed line for any hold with
    // no authored reason (`withheldReasonText`'s default) AND the UNWITNESSABLE refusal's interim line,
    // and that set of readers INCLUDES the already-failing household (`?seed=failing`) — the rethink
    // clause's own worst-moment class — so the net must hold for the worst reader on the key. Control
    // arm: a sibling hold that names its own reason stays out.
    expect(isMortalityKey('recHoldGeneric'), 'the fail-closed hold line whose readers include the already-failing cohort').toBe(true)
    expect(isMortalityKey('recHoldDemotionAxis'), 'a hold that names its own reason stays out').toBe(false)
    expect(lintCopy(copy.recHoldGeneric, ['catastrophe'])).toEqual([])
  })

  it('staticDisclosures is deliberately OUT of the gate — proven meaningful: its directive WOULD trip', () => {
    // copyGuard never enumerates staticDisclosures; this asserts WHY (so the exclusion can't
    // silently become vacuous — burned/070). The R13 line is a legal mandatory directive.
    expect(lintCopy(staticDisclosures.honestLimitsValidate, ['advice-verb']).length).toBeGreaterThan(0)
  })

  // ============================================================================================
  // U10 — the require-hedge gate (the INVERSE shape): a control readout / recommendation headline
  // must WEAR a hedge, so a plan-moving claim is never a bald "buys you 3 years" (R12). The gate is
  // control-SCOPED (isControlKey) — never run over terse honest verdicts ("On track"). Contract #4,
  // docs/plans/3-controls.md. The U10-6 UI strings land the control keys LATER; today the sweep is
  // empty, so the canary + adversarial corpus carry the non-vacuity proof.
  // ============================================================================================

  const controlGates: CopyGate[] = ['false-certainty', 'advice-verb', 'superlative', 'require-hedge']

  it('the Medicare card’s $0-arm POINTER twins stay FIGURE-FREE — they sit outside require-hedge only because they claim no amount (Briggsy, 2026-10-16)', () => {
    for (const k of ['medicareExtrasPointerOne', 'medicareExtrasPointer'] as const) {
      const s = copy[k]
      expect(isControlKey(k), `${k}: the mechanism family is not control-scoped`).toBe(false)
      expect(s, 'no digit, no dollar, no tilde: an amount would re-enter the hedged irmaaStep* family').not.toMatch(/[0-9$~]/)
      expect(lintCopy(s, ['false-certainty', 'advice-verb', 'superlative', 'free-numeral', 'catastrophe']), s).toEqual([])
    }
  })

  it('the conversion-demotion hinge, every branch (council wf_be96737b-9a7): control-scoped, every gate clean (survival claims included), no direction, tie, figure or "here"', () => {
    const order = copy.leverPolicyProportional
    const winnerOrder = copy.leverPolicyTaxableFirst
    const lines: ReadonlyArray<readonly [string, string]> = [
      ['recGradeNoteHingeNoConversionPlanToday', copy.recGradeNoteHingeNoConversionPlanToday],
      ['recGradeNoteHingeNoConversionTwin', copy.recGradeNoteHingeNoConversionTwin],
      ['recGradeNoteHingeNoConversionRunnerUp', copy.recGradeNoteHingeNoConversionRunnerUp],
      ['recGradeNoteHingeNoConversionOtherOrderRanked', slots.recGradeNoteHingeNoConversionOtherOrderRanked(order, winnerOrder)],
      ['recGradeNoteHingeNoConversionOtherOrderUnscored', slots.recGradeNoteHingeNoConversionOtherOrderUnscored(order, winnerOrder)],
      ['recGradeNoteHingeNoConversionRunnerUpOtherOrderRanked', slots.recGradeNoteHingeNoConversionRunnerUpOtherOrderRanked(order, winnerOrder)],
      ['recGradeNoteHingeNoConversionRunnerUpOtherOrderUnscored', slots.recGradeNoteHingeNoConversionRunnerUpOtherOrderUnscored(order, winnerOrder)],
    ]
    for (const [k, s] of lines) {
      expect(isControlKey(k), `${k}: a plan-moving grade note wears its modal (the recGradeNote prefix)`).toBe(true)
      expect(lintCopy(s, [...controlGates, 'survival-claim', 'catastrophe', 'free-numeral']), s).toEqual([])
      expect(SURVIVAL_CLAIMS.some((re) => re.test(s)), s).toBe(false)
      // The comparison the demotion read (the recommended plan against the plan that converts nothing) is named by its
      // CAUSE, never by a side: the demotion fires on a shape residual that can flatter converting, so no line says the
      // recommended plan or the plan read is ahead, behind, better or worse (these regexes), and none quotes a dollar
      // figure (that gap is ungraded and leans toward conversion). The one rank a line may state is the second
      // sentence's "it ranked below the “<order>” plan / the runner-up" (named since the 2026-12-03 re-read, where "that one" read three ways): the recommended order with no conversion against the plan
      // read, a fact off the shipped ranking, never against the plan today. Council wf_61a00a4d-cc4 struck "too close to call" (the pair sat 5.8 to
      // 6.7 SE apart), and wf_be96737b-9a7 bans an odds tie and "here" (the old line's "close to this one here").
      expect(s).not.toMatch(/\b(ahead|behind|better|worse|more|less|beats?|wins?|won|loses?|lost|safer|riskier)\b/i)
      expect(s).not.toMatch(/too close to call|\$|\d|\bhere\b|\btie\b|same odds/i)
      expect(s, 'the plan read is never ranked against the plan today').not.toMatch(/ranked[^.]*plan today|plan today[^.]*ranked/i)
    }
    // The slots' parameters are the two orders' labels, quoted, never a re-typed per-seed phrase; a rank clause names its
    // comparand (review F1: "it ranked lower" named none, so a reader filled in "your plan today").
    for (const [k, s] of lines.slice(3)) {
      expect(s, k).toContain(`“${order}”`)
      expect(s, k).toContain(`“${winnerOrder}” without its conversion is a different strategy`)
      if (/ranked/.test(s)) expect(s, k).toMatch(/ranked below (the “[^”]+” one|the runner-up)\.$/)
    }
  })

  it('every control readout passes the ban-gates AND wears a hedge (require-hedge — sweeps when U10-6 lands)', () => {
    for (const [k, v] of entries.filter(([k]) => isControlKey(k))) {
      expect(lintCopy(v, controlGates), `${k}: "${v}"`).toEqual([])
    }
    // slot-rendered control readouts too (the numeric channel — rendered via SLOT_RENDER, as the
    // other loops do). Both sweeps are empty TODAY; the machinery below proves they are not vacuous.
    for (const [name, rendered] of Object.entries(SLOT_RENDER).filter(([name]) => isControlKey(name))) {
      expect(lintCopy(rendered, controlGates), `${name}: "${rendered}"`).toEqual([])
    }
  })

  it('the require-hedge machinery works end-to-end (predicate scope + gate polarity — non-vacuity canary)', () => {
    // predicate: control readouts IN, chart chrome + terse verdicts OUT
    expect(isControlKey('rothDeltaReadout'), 'a roth readout is control-scoped').toBe(true)
    expect(isControlKey('sequencingPolicyNote'), 'a sequencing readout is control-scoped').toBe(true)
    expect(isControlKey('twoFuturesDeltaHeadline'), 'the two-futures delta headline is control-scoped').toBe(true)
    expect(isControlKey('ladderBarLabel'), 'ladder chart chrome is NOT control-scoped').toBe(false)
    expect(isControlKey('bandLegendMedian'), 'band chart chrome is NOT control-scoped').toBe(false)
    expect(isControlKey('outcomeOnTrack'), 'a terse honest verdict wears no forced hedge').toBe(false)
    expect(isControlKey('survivorReadoutEyebrow'), 'an existing survivor readout is NOT swept in').toBe(false)
    // U16 §S3 — the recommendation-surface PLAN-MOVING keys MUST be control-scoped (mutant c: remove a
    // prefix from CONTROL_KEY_PREFIXES and require-hedge stops biting that key — this canary goes RED).
    // Each row is one prefix's representative key; the grade WORDS + nameplate stay verdict-scoped (out).
    expect(isControlKey('recDeltaLeaveMore'), 'the delta-as-hero is control-scoped (require-hedge)').toBe(true)
    expect(isControlKey('recSkewMedian'), 'the skew median quote is control-scoped').toBe(true)
    expect(isControlKey('recDeltaTypical'), 'the heros median qualification is control-scoped').toBe(true)
    expect(isControlKey('recDeltaTypicalNone'), 'the qualifications no-dollar arm is control-scoped').toBe(true)
    expect(isControlKey('recDeltaTypicalBehind'), 'the qualifications behind arm is control-scoped').toBe(true)
    expect(isControlKey('recGradeNoteShape'), 'the ShapeDisclosure/hinge notes are control-scoped').toBe(true)
    expect(isControlKey('recComposeAlready'), 'the compose reassurance is control-scoped').toBe(true)
    expect(isControlKey('recHoldTrend'), 'the withheld reasons are control-scoped').toBe(true)
    expect(isControlKey('recRunnerUpWhy'), 'the runner-up "why this beat it" is control-scoped').toBe(true)
    expect(isControlKey('recDiscSsClaimFixed'), 'the delta disclosures are control-scoped').toBe(true)
    // The pay-less-tax ALL-IN copy (build spec D7, HIS words 2026-10-05): the unpriced hero arm and the
    // all-in scope note are plan-moving claims, so their PREFIXES must put them under require-hedge.
    expect(isControlKey('recDeltaPayLessTaxUnpriced'), 'the unpriced hero arm is control-scoped').toBe(true)
    expect(isControlKey('recDiscAllInScope'), 'the all-in scope note is control-scoped').toBe(true)
    expect(isControlKey('recommendGradeConfident'), 'the terse GRADE WORD stays verdict-scoped (no forced hedge)').toBe(false)
    expect(isControlKey('recommendBaselineNameplate'), 'the baseline nameplate stays verdict-scoped').toBe(false)
    // gate polarity: a bald deterministic claim FAILS, a hedged one PASSES
    expect(lintCopy('The conversion saves you three years.', ['require-hedge']).length, 'bald → fail').toBeGreaterThan(0)
    expect(lintCopy('Converting could help in about 8 of 10 futures.', ['require-hedge']), 'hedged → pass').toEqual([])
  })

  // 2026-09-08 — THE rec* SCOPE CANARY. copyGuard's scopes are prefix ALLOWLISTS, so a NEW `rec*` key
  // lands in NEITHER scope silently — the hole that left the RecommendationViz aria sentence outside
  // require-hedge until it was renamed `recDeltaVizAria`. `/^rec(?!over)/` is the net: a bare `/^rec/`
  // would sweep the 16 `recovery*`/`recover*` intake keys (`copy.ts`, from `recoveryHeading` on), which are correctly
  // unscoped. The two allowlists are SPLIT because the surfaces differ: an unscoped FLAT key rides only
  // the three universal gates (the `entries` loops at the top of this file — superlative and free-numeral
  // are verdict-scoped); an unscoped SLOT rides the four voice gates (survival-claim included) + catastrophe (the SLOT_RENDER loop
  // above) and NEVER the flat loops. So a FLAT exception is legal only for chrome that speaks no figure
  // AND crowns nothing (both pinned below), and a SLOT exception only where the figure is R3's sanctioned
  // calendar year and no modal belongs — BY NAME, never by prefix.
  const REC_SCOPED = /^rec(?!over)/
  const UNSCOPED_FLAT_REC: readonly string[] = [
    'recVizWithLabel', 'recVizWithoutLabel', 'recSeeRunnerUp',
  ]
  const VERDICT_ONLY_REC_SLOTS: readonly string[] = ['recommendRecordSavedIn']

  it('every rec* key is verdict-scoped, control-scoped, or a NAMED figure-free exception', () => {
    const flat = Object.keys(copy).filter((k) => REC_SCOPED.test(k))
    const slotNames = Object.keys(slots).filter((k) => REC_SCOPED.test(k))
    expect(flat.length, 'the rec* surface is non-empty (the net works)').toBeGreaterThan(40)
    expect(slotNames.length, 'the rec* SLOT surface is non-empty too').toBeGreaterThan(0)
    // Non-vacuity: the `over` exclusion is load-bearing AND live — the recovery keys exist and stay out.
    const recovery = Object.keys(copy).filter((k) => /^recover/.test(k))
    expect(recovery.length, 'the recovery keys exist').toBeGreaterThan(0)
    expect(recovery.some((k) => REC_SCOPED.test(k)), 'and the net excludes every one').toBe(false)

    const unscopedFlat = flat.filter((k) => !isVerdictKey(k) && !isControlKey(k))
    expect(unscopedFlat.slice().sort()).toEqual([...UNSCOPED_FLAT_REC].sort())
    // Every exception is figure-free chrome: a numeral or a dollar sign makes it a plan-moving claim,
    // which belongs in a scope, not on this list. AND every one must crown nothing: `superlative` is
    // VERDICT-scoped (copyGuard.ts:19-23), so these ride only the three universal gates — and
    // without the second arm `recVizWithLabel: 'The best strategy'` (R12's crowning sin) would ship green
    // as the recommended side's legend name on Tax Strategies' Summary and Comparison charts.
    for (const k of UNSCOPED_FLAT_REC) {
      expect(copy[k as CopyKey], `${k} is allowlisted, so it must speak no figure`).not.toMatch(/[\d$]/)
      expect(lintCopy(copy[k as CopyKey], ['superlative']), `${k} is unscoped, so it must crown nothing`).toEqual([])
    }
    // No SLOT may sit outside CONTROL scope: a slot exists to carry a FIGURE, so an unscoped one is the
    // pre-rename `recVizAria` shape by construction. VERDICT scope is deliberately NOT counted as
    // protection here (2026-09-08) — it buys a SLOT nothing: the SLOT_RENDER sweep above runs
    // false-certainty/advice-verb/superlative/survival-claim (+catastrophe) over EVERY slot whatever its scope,
    // `require-hedge` runs over isControlKey slots ALONE, and free-numeral never runs over slots at all.
    // So naming the next AT sentence `recommendVizAria` rather than `recDeltaVizAria` would have kept
    // this canary green while require-hedge went silent — the pre-rename hole, re-opened under a
    // verdict-shaped name.
    const unscopedSlots = slotNames.filter((k) => !isControlKey(k) && !VERDICT_ONLY_REC_SLOTS.includes(k))
    expect(unscopedSlots, 'a rec* slot carries a figure — it must be control-scoped').toEqual([])
    // The one allowlisted verdict-only slot is real, and genuinely outside control scope: a calendar year
    // is R3's sanctioned numeric channel on the saved-record card, and "Saved in 2026." wears no modal by
    // design. Both arms keep the allowlist from going stale into a silent free pass.
    expect(slotNames, 'the named verdict-only slot still exists').toContain(VERDICT_ONLY_REC_SLOTS[0])
    expect(isControlKey(VERDICT_ONLY_REC_SLOTS[0]!), 'and it is genuinely unscoped by control').toBe(false)
  })

  it('require-hedge catches bald deterministic control claims (≥8) — the calm-but-wrong family', () => {
    const mustFail = [
      'This conversion buys you 3 years.',
      'Converting saves $40,000.',
      'This strategy wins.',
      'Your taxes will drop.',
      'The Roth conversion adds four years to the plan.',
      'Sequencing taxable first gives you an extra $12,000.',
      'The survivor keeps $1,200 more a month.',
      'This move puts the survivor over the line.',
      'The delta is three years.',
      'Converting now is the difference.',
    ]
    for (const s of mustFail) {
      expect(lintCopy(s, ['require-hedge']).length, `MUST fail (no hedge): "${s}"`).toBeGreaterThan(0)
    }
  })

  it('require-hedge passes properly hedged control readouts (≥8), incl. the "X of 10" frequency frame', () => {
    const mustPass = [
      'Converting could help in about 8 of 10 futures.',
      `The survivor’s money lasts in ${slots.xOfTen(8)} futures instead of ${slots.xOfTen(6)}.`,
      'This looks to be worth roughly a few years longer, around the median.',
      'A conversion may lift the survivor toward steadier ground.',
      'These odds assume today’s plan; a different order can move them.',
      'Sequencing taxable first tends to stretch the taxable bucket.',
      `Converting lands you near ${slots.withOdds(slots.xOfTen(8))}.`,
      'The survivor keeps about ~$1,200 more a month, most likely.',
      'Delaying often leaves a little more room before Medicare.',
      'We estimate the shift is usually small.',
    ]
    for (const s of mustPass) {
      expect(lintCopy(s, ['require-hedge']), `MUST pass (hedged): "${s}"`).toEqual([])
    }
  })

  it('require-hedge is non-vacuous — a hedge-less string always goes red, and the catalog can never empty', () => {
    // With no hedge token present — equivalently, as if HEDGE_TOKENS were EMPTIED (no matcher can
    // ever fire) — the gate flags EVERY string. That is the loud failure an emptied catalog produces,
    // never a silent green (burned/070).
    expect(lintCopy('The conversion changes the plan.', ['require-hedge']).length).toBeGreaterThan(0)
    expect(HEDGE_TOKENS.length, 'the hedge catalog is never empty').toBeGreaterThan(0)
    // Load-bearing proof: the sole hedge token IS what flips the verdict — drop it from the same
    // sentence and it goes red (so a catalog that failed to cover it would wrongly flag honest copy).
    expect(lintCopy('Converting could change the plan.', ['require-hedge']), 'with a hedge → clean').toEqual([])
    expect(lintCopy('Converting changes the plan.', ['require-hedge']).length, 'hedge removed → red').toBeGreaterThan(0)
  })

  it('the hedge catalog already covers honest verdict/plan copy — a future re-scope never rewords it', () => {
    // ladderPlanCaveat is chart chrome (NOT control-scoped today), but were it ever pulled under
    // require-hedge it already wears a hedge ("assume" + "can move them") — the tokens must cover it
    // so the gate never pressures an author to reword honest copy.
    expect(lintCopy(copy.ladderPlanCaveat, ['require-hedge']), copy.ladderPlanCaveat).toEqual([])
    // the verdict magnitude clauses wear theirs too ("looks to be" / "would").
    expect(lintCopy(slots.verdictRoomClause('6,500'), ['require-hedge'])).toEqual([])
    expect(lintCopy(slots.verdictTrimClause('2,500'), ['require-hedge'])).toEqual([])
    // the two room-denying unsized forms (the register's Tier 0 room sentence) — "would" carries both
    expect(lintCopy(slots.verdictRoomWithinStep('6,500'), ['require-hedge'])).toEqual([])
    expect(lintCopy(slots.verdictRoomSurvivorShort('6,500'), ['require-hedge'])).toEqual([])
  })

  // --- THE UNIT-INERTNESS BAN (Tier-0, 2026-08-03) pinned the assumption panel's spend-period help, the copy that defended
  //     its re-label toggle against a 12× retype. RETIRED at Act 6 · RC18 with the panel: the toggle and its help are gone,
  //     and the Retirement expenses drawer asks the unit WITH the figure (RC13b's walk rule, `spend-period-unconfirmed`), so no
  //     surface re-labels a committed figure any more. ---
})
