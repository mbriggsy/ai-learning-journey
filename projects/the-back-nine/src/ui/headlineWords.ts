/**
 * src/ui/headlineWords.ts: the main answer's words where the household chose a spending style (Guardrails, or Floor and
 * Ceiling). One composer for every host: the Analysis tabs, Snapshot's ring card, Cash Flows' pinned answer, Goals' stop
 * tile, the failure page and speech. The words are the rulings' (`docs/decisions/spending-rule-council-headline.md`, cited
 * as S1 to S27); they live in `copy.ts` under `styled*`, and this file picks which, off the one reading that decides the
 * state (`headlineReadingFor`, `workbench/whatIfRun.ts`).
 *
 * WHY ONE COMPOSER. A style raises the odds, or brings the date sooner, by cutting what the household lives on. So a count
 * or a date read with it never stands without its price, and the figure without the style stands beside it. A host that
 * wrote its own lead and forgot the price would show a better answer for free.
 *
 * WHAT STOPS A HOST DROPPING IT. A host hands over its own words of today as a required argument and gets one of three arms
 * back. `today` returns those words themselves, so a plan with no style prints exactly what it did. `ruled` has no field
 * called `lead` (its own is `ruledLead`), so a host that just prints `words.lead` does not compile. A host that takes the
 * ruled lead and leaves the price does compile: only a test over every host catches that one.
 *
 * A LEAF: it imports no screen and no stylesheet, so any host can read it, the ones in the start-up code included.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { lastYearTried } from '@engine/dateSearch'
import type { SpendingRuleFacts, SpendingStyleKind } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { offsetHasPassed } from '@viz/curveMarks'
import { copy, slots, type PriceBase, type PriceSeat, type StyledAgainst, type StyledDateClaim, type StyledDateWithout, type StyledLimit, type StyledPriceForm, type StyledShare } from './copy'
import { datePhrase, floorLineText, passedStopYear } from './dateHero'
import { dateOddsText } from './dateOdds'
import { earlierStopYears, type EarlierStopYears } from './earlierStopYears'
import { outcomeWord } from './outcomeStates'
import { countWords, readingCount } from './readingCount'
import { driftBelowPlan, driftNamesOf, driftWhen, futuresOf, lowerShareOf, lowYearTie, settingShare, shareOfPlan, unreadSentences, yearsLimitOf } from './ruleFigures'
import type { RunOutShare } from './runOutShare'
import { styleName } from './spendingStyleName'
import { verdictReadingText } from './verdictSentence'
import { stopPassedOf } from './workbench/tableRun'
import type { HeadlineReading, RetiredHeadlineState, RuledPair, TypedStopState, WhatIfReading, WorkingHeadlineState } from './workbench/whatIfRun'

// ── The hosts ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Who is printing the answer. The name settles everything that differs between hosts, so no host can ask for a wrong mix:
 *  - `tabs`, the five Analysis tabs: the strip voice, over a page with a ring. `tab`: Probability itself, which alone gives
 *    S8's cause and is where every other tab points. `planHalf`: which of Probability's two halves reads your plan. On the
 *    right its picker says "Your plan", so its ring is "your plan's ring". On the left it is the empty new what-if beside a
 *    kept one, under a picker that says "New what-if", so its ring is named by what it reads. `none`: neither does.
 *  - `snapshot`, its ring card: the full voice, beside its own ring, whose caption already prints the grade.
 *  - `ringless`: the full voice and no ring of its own, so its date lead gives the style's odds (S7). Cash Flows' pinned
 *    answer, Goals' stop tile, the failure page, and speech.
 */
export type HeadlineHost = { readonly kind: 'tabs'; readonly tab: 'probability' | 'other'; readonly planHalf: 'right' | 'left' | 'none' } | { readonly kind: 'snapshot' } | { readonly kind: 'ringless' }

export interface HeadlineContext {
  readonly host: HeadlineHost
  /** Calendar years since the plan was built (`planClockAnchor`): a date that has passed is said as passed. */
  readonly planClockYears: number
}

// ── What a host gets ────────────────────────────────────────────────────────────────────────────────────────────

/** No style (or no count to read one against): the host's own words, the same object it handed over. */
export interface TodayWords<T> {
  readonly kind: 'today'
  readonly words: T
}

/** The plan holds a style and the answer stays as entered: the style unread, or the essentials' own date alone. No price
 *  is owed, and the ring is left as it is. */
export interface EnteredWords {
  readonly kind: 'entered'
  readonly lead: string
  /** The essentials' date line, after the lead, where the only date is theirs. */
  readonly essentials: string | null
  /** Why the style was not read: the reason itself on Snapshot, where to find it beside the folder tabs. Null where the
   *  style was read, and on a host with no seat for it. */
  readonly why: string | null
  readonly spoken: string
}

/** The answer read with the style. */
export interface RuledWords {
  readonly kind: 'ruled'
  /** The count or the date with the style, then the one without it. On Snapshot, all retired, it stands under the ring and
   *  leaves out the grade the ring prints. */
  readonly ruledLead: string
  /** What stands with that lead, one element a host cannot take half of: the price (S1), and still working, after it, what
   *  the same stop year reads without the style. Null only where neither is owed. */
  readonly price: string | null
  /** Beside the folder tabs, all retired, where no price is owed: where to read what the style does to spending. */
  readonly pointer: string | null
  /** Still working, the notes after the price, which a host prints through {@link notesUnderDate}: the style's date is the
   *  last year B9 tries; its earlier years that clear, or why its date is later; the essentials' own date, where that is the
   *  only one as entered. */
  readonly edge: string | null
  readonly earlier: string | null
  readonly essentials: string | null
  /** Under this host's ring: the count without the style, and the price where the lead has no date for it to stand with
   *  (S1). Each is null where the host has no ring or its lead already gives it. */
  readonly ring: { readonly row: string | null; readonly price: string | null }
  /** The whole answer as speech, the same on every host: the Shell speaks when this changes. */
  readonly spoken: string
}

export type HeadlineWords<T> = TodayWords<T> | EnteredWords | RuledWords

/**
 * Still working, the notes under a date read with the style and its price, as the one paragraph every host prints, or null
 * where none stands: the style's date is the last year B9 tries, its earlier years that clear, then the essentials' line.
 * One paragraph: each on a line of its own would cost the rings under them a line apiece. `asEntered`: the
 * essentials' line as the host prints it beside today's date, with any note of its own after it. The composer hands a line
 * only where the essentials' date is the one date as entered, so on a split budget whose two dates are both found the host's
 * own stays; a host that prints none there hands over nothing.
 */
export const notesUnderDate = (words: RuledWords, asEntered: readonly string[]): string | null =>
  sentences(words.edge, words.earlier, ...(words.essentials === null ? asEntered : [words.essentials]))

/** What a host hands over: its own words of today, with its lead among them where it has one. */
export interface HostWords {
  readonly lead?: string
}

// ── The price (S1 to S6, S27) ───────────────────────────────────────────────────────────────────────────────────

/** What a price is read off: one run (or one stop year) read both ways, with the style's own facts there. `dateGained`:
 *  the style brings this date sooner, or is the only way to have one, which is owed a price at any count. A what-if's half
 *  has no date of its own, so it passes false. */
export interface PricedReading extends RuledPair {
  readonly dateGained: boolean
}

/** The style brings your plan's date sooner, or is the only way to have one ({@link PricedReading}'s `dateGained`). */
export const gainsDate = (state: WorkingHeadlineState | TypedStopState['state']): boolean => state === 'sooner' || state === 'only-with'

/** What the words of a price read from the side's own copy of the plan. */
export type PricedDraft = Pick<ScenarioDraft, 'people' | 'budget' | 'spendingStyle' | 'startCalendarYear'>

/** S1's gate. A price is owed wherever a reading with the style shows a count no lower than the count without it, or a date
 *  it gained, and some future has a year below the plan. */
export function priceOwed(p: PricedReading): boolean {
  const ruled = readingCount(p.ruled)
  const entered = readingCount(p.entered)
  return p.facts.yearBelowPlanFutures > 0 && (p.dateGained || (ruled !== null && entered !== null && ruled.n >= entered.n))
}

/** The count in every 100 a share prints as, a bound at its end (S6: "fewer than 1 of 100" is 0, "more than 99" is 100), so
 *  a difference of two always agrees with the two Comparisons and Confidence print. */
const printedShare = (s: RunOutShare): number => (s.kind === 'fewer' ? 0 : s.kind === 'about' ? (s.n ?? 0) : 100)

const asShare = (s: RunOutShare): StyledShare => (s.n === undefined ? { kind: s.kind } : { kind: s.kind, n: s.n })

/**
 * Which of S3's forms a price takes. `first`: the first that applies (S3). `like-for-like` (council P's Q2 and Q3, U11;
 * it amends S3, the U7 chair's rejection of the shared below-plan count and U10's word-for-word date bar, by name): where
 * a Guardrails price stands beside another style still working, or on each Guardrails bar of Odds by stop year, it counts
 * what Floor and Ceiling's form counts, so the two read on one measure: the futures below the plan, then the ones at the
 * essentials as a part of them ({@link stylePriceForm}). Floor and Ceiling's own form is the same under both.
 */
export type PriceFormPick = 'first' | 'like-for-like'

/** S3: the form a price takes, the first that applies, or the like-for-like form ({@link PriceFormPick}). Guardrails' limit
 *  is the essentials; Floor and Ceiling's is the one its futures met. */
export function stylePriceForm(facts: SpendingRuleFacts, draft: PricedDraft, seat: PriceSeat, pick: PriceFormPick = 'first'): StyledPriceForm {
  const of = (count: number): RunOutShare => futuresOf(count, facts.futures)
  const belowCount = of(facts.yearBelowPlanFutures)
  const below = asShare(belowCount)
  const limitCount = of(facts.yearOnLimitFutures)
  const limited = { atLimit: asShare(limitCount), limit: limitOf(facts, draft), years: Math.max(1, Math.round(facts.yearsOnLimitMedian ?? 1)) }
  if (facts.style === 'floor-and-ceiling') {
    // Every future with any year cut leads, then the ones cut as far as it goes: the second count alone read as "the rest
    // are never cut".
    return facts.yearOnLimitFutures > 0 ? { form: 'cut-limit', cut: below, ...limited } : { form: 'below', below }
  }
  const d = facts.deepest
  // The like-for-like form: the futures below the plan lead, the ones at the essentials follow as a part of them (the
  // engine nests the two, `reduceRuleFacts`), with no typical share and no count of cuts beside them. Where no count at the
  // essentials prints (none, or under 1 of 100), the 1-in-10 low year as a part instead, then the count below alone.
  if (pick === 'like-for-like') {
    if (facts.yearOnLimitFutures > 0 && limitCount.kind !== 'fewer') return { form: 'below-limit-part', below, ...limited }
    return d !== undefined ? belowLow(facts, d, belowCount) : { form: 'below', below }
  }
  // The 1-in-10 future never went below the plan.
  if (d === undefined) return { form: 'below', below }
  const drift = driftBelowPlan(facts.drift)
  const typical = drift === null ? null : { share: shareOfPlan(drift.ratio), when: whenOf(draft, drift, seat) }
  if (d.ranOut !== true && d.atLimit === 'none') {
    if (typical !== null) return { form: 'typical-low', ...typical, low: asShare(lowShareOf(facts, d)), level: shareOfPlan(d.ratio) }
    return belowLow(facts, d, belowCount)
  }
  const reachesLimit = printedShare(limitCount) >= 10
  if (typical !== null) return reachesLimit ? { form: 'typical-limit', ...typical, ...limited } : { form: 'typical-below', ...typical, below }
  // A cut from spending a raise had already lifted leaves the year above the plan, so more futures can take a cut than fall
  // below the plan; a cut count larger than the count before it would read as a mistake.
  const cut = of(facts.anyCutFutures ?? facts.cutFutures)
  if (printedShare(cut) <= printedShare(belowCount)) return { form: 'below-cut', below, cut: asShare(cut) }
  return reachesLimit && seat !== 'row' ? { form: 'below-limit', below, ...limited } : { form: 'below', below }
}

/** The 1-in-10 low year's count: the tenth, or where many futures share that low year their measured count, always "of
 *  100": "1 of 10" right after "lasts in 9 of 10 futures" reads as the tenth that fails. */
const lowShareOf = (facts: SpendingRuleFacts, d: Extract<NonNullable<SpendingRuleFacts['deepest']>, { ratio: number }>): RunOutShare =>
  lowYearTie(d, facts.futures) ?? futuresOf(Math.ceil(facts.futures / 10), facts.futures)

/** Guardrails' count below the plan with the 1-in-10 low year as a part of it, else that count alone. "10 of them" is true
 *  only where the first count holds them, so the part prints only where the futures at or below the low year that also
 *  have a funded year below the plan (`futuresAtOrBelowBelowPlan`) read as the same count as the part: the tenth holds
 *  every future that ran out, with or without a year below the plan behind it, and a part read off the tenth alone would
 *  claim futures the first count never held. And a level a hair under the plan prints "just under 100%", which says less
 *  than the count before it. A pick that ran out, or that stands at the essentials, has no low year to give. */
function belowLow(facts: SpendingRuleFacts, d: NonNullable<SpendingRuleFacts['deepest']>, belowCount: RunOutShare): StyledPriceForm {
  const below = asShare(belowCount)
  if (d.ranOut === true || d.atLimit !== 'none') return { form: 'below', below }
  const low = lowShareOf(facts, d)
  const nested = futuresOf(d.futuresAtOrBelowBelowPlan, facts.futures)
  return nested.words === low.words && Math.round(d.ratio * 100) < 100 ? { form: 'below-low', below, low: asShare(low), level: shareOfPlan(d.ratio) } : { form: 'below', below }
}

function limitOf(facts: SpendingRuleFacts, draft: PricedDraft): StyledLimit {
  const budget = budgetGoverns(draft.budget)
  const met = yearsLimitOf(facts)
  if (met === 'essentials') return { kind: 'essentials', budget }
  const lower = lowerShareOf(draft)
  return met === 'lower' && lower !== undefined ? { kind: 'lower', share: settingShare(1 - lower) } : { kind: 'either', budget }
}

/** S2: whose age the typical share is read at; on the Analysis tabs, that calendar year. */
const whenOf = (draft: PricedDraft, d: NonNullable<SpendingRuleFacts['drift']>, seat: PriceSeat): string =>
  seat === 'full' ? driftWhen(driftNamesOf(draft.people), d) : slots.styledInYear(draft.startCalendarYear + d.year)

/** THE PRICE, its own sentence, or null where none is owed (S1). One function for every seat: under the lead, beside the
 *  tabs, under a ring, and under a what-if's half (S27), off that half's own run and its own copy of the plan. `base`: what
 *  its shares are shares of, which is the what-if's own spending where the what-if changes it. */
export function stylePrice(p: PricedReading, draft: PricedDraft, seat: PriceSeat, base: PriceBase = 'plan', pick: PriceFormPick = 'first'): string | null {
  return priceText(p, draft, seat, 'own', base, pick)
}

/** What a style takes off spending in one run, for a table whose column head says that and whose rows stand beside both counts:
 *  the price's words with no opening. It prints wherever some future has a year below the plan, so a count the style LOWERS
 *  shows its cuts too, and never leaves out a price S1's gate owes ({@link priceOwed} asks for the same futures and more). Null
 *  where no future has one. */
export const styleCost = (facts: SpendingRuleFacts, draft: PricedDraft, pick: PriceFormPick, base: PriceBase): string | null =>
  facts.yearBelowPlanFutures > 0 ? slots.styledCost(stylePriceForm(facts, draft, 'full', pick), base) : null

/** The same price named by its stop year ("Stopping in 2036 comes with less spending: …", S8's form), or null where none is
 *  owed: for a seat that shows many stop years, where the year is what tells the reader which one it costs. */
export function stopYearPrice(p: PricedReading, draft: PricedDraft, year: number, seat: PriceSeat, pick: PriceFormPick): string | null {
  return yearPrice(p, draft, year, seat, 'own', pick)
}

const yearPrice = (p: PricedReading, draft: PricedDraft, year: number, seat: PriceSeat, figures: Figures, pick: PriceFormPick = 'first'): string | null =>
  priceOwed(p) ? slots.styledEarlierPrice(year, priceForm(p.facts, draft, seat, figures, pick), seat) : null

/** The widest a style's price can print on a plan, for a seat that holds it hidden (a half's row, before its run lands).
 *  `state`: the widest of any state, or of the one where the 1-in-10 future never goes below the plan. */
export function stylePriceReserve(style: SpendingStyleKind, draft: PricedDraft, seat: PriceSeat, base: PriceBase = 'plan', state: 'any' | 'never-below' = 'any'): string {
  return longest((state === 'any' ? widestForms : neverBelowForms)(style, draft, seat).map((form) => slots.styledPrice(form, seat, base)))
}

/**
 * The price your plan's answer owes while someone works, in the full voice (S1, S2), at the headline year: the same words
 * every host prints for it, in every date state (under the date, or with no date under the ring). Null where none is owed,
 * and where the answer is not read with the style. For a page with no ring of its own that draws the style's year with no
 * answer pinned above it: Health Care's stop line, and the downloaded pair's plan side.
 */
export function workingPrice(reading: HeadlineReading): string | null {
  return reading.kind === 'working' ? priceText({ ...reading, dateGained: gainsDate(reading.state) }, reading.draft, 'full', 'own') : null
}

// ── The composer ────────────────────────────────────────────────────────────────────────────────────────────────

/** `own`: the reading's own figures. `widest`: the same sentences with every figure at its widest. */
type Figures = 'own' | 'widest'

export function headlineWords<T extends HostWords>(reading: HeadlineReading, context: HeadlineContext, today: T): HeadlineWords<T> {
  return compose(reading, context, today, 'own')
}

/**
 * The hidden copy a host stacks under its words, so a new answer in the same state moves nothing below them: the same arms
 * and the same sentences, every figure at its widest, so a host draws it through the same element. `today`: the host's own
 * reserve words. Beside the folder tabs the price is null: that row's height is the tabs' own, and the widest words there
 * would only hold it taller.
 */
export function headlineReserve<T extends HostWords>(reading: HeadlineReading, context: HeadlineContext, today: T): HeadlineWords<T> {
  return compose(reading, context, today, 'widest')
}

function compose<T extends HostWords>(reading: HeadlineReading, context: HeadlineContext, today: T, figures: Figures): HeadlineWords<T> {
  switch (reading.kind) {
    case 'today':
      return { kind: 'today', words: today }
    case 'entered':
      return enteredWords(reading, context, today)
    case 'retired':
      return retiredWords(reading, context.host, figures)
    case 'working':
      return reading.state === 'typed' ? typedWords(reading, context, figures) : workingWords(reading, context, figures)
  }
}

type Entered = Extract<HeadlineReading, { kind: 'entered' }>

function enteredWords<T extends HostWords>(r: Entered, { host, planClockYears }: HeadlineContext, today: T): TodayWords<T> | EnteredWords {
  const rule = styleName(r.style)
  if (r.why === 'essentials') {
    const lead = slots.styledNoDateLead(lastYearOf(r), rule, null)
    const essentials = floorLineText(r.essentials, r.windowYears, clockOf(r.draft, planClockYears))
    return { kind: 'entered', lead, essentials, why: null, spoken: `${lead} ${essentials}` }
  }
  const why = unreadWhy(r, host, rule)
  if (r.entered.kind === 'headline') {
    const { outcomeState, xOfTen } = r.entered.headline
    const word = outcomeWord(outcomeState, 'as-entered')
    // A run the engine turned down has no count either way, and the host's own words already say so.
    if (word === null) return { kind: 'today', words: today }
    const lead = slots.styledLeadUnread(word, verdictReadingText(outcomeState, xOfTen.value), rule)
    return { kind: 'entered', lead, essentials: null, why, spoken: lead }
  }
  const unread = r.typed ? slots.typedStyleUnread(rule) : slots.styledDateUnread(rule)
  const lead = today.lead === undefined ? unread : `${today.lead.endsWith('.') ? today.lead : `${today.lead}.`} ${unread}`
  return { kind: 'entered', lead, essentials: null, why, spoken: lead }
}

function unreadWhy(r: Extract<Entered, { why: 'unread' }>, host: HeadlineHost, rule: string): string | null {
  if (host.kind === 'ringless') return null
  // The cause's own sentences, without the last, which is about the ring Probability prints it under.
  if (host.kind === 'snapshot') return unreadSentences(r.cause, rule, copy.probabilityRuleSelfPlan).slice(0, -1).join(' ')
  // Still working, the reason stands in Probability's key-metric column, whichever two halves are open.
  if (r.entered.kind === 'offset') return host.tab === 'probability' ? copy.styledWhyHere : copy.styledWhyTab
  if (host.planHalf === 'none') return slots.probabilityRuleWhereNoHalf(rule, host.tab === 'probability')
  if (host.tab === 'other') return copy.styledWhyTab
  return host.planHalf === 'right' ? copy.styledWhyRing : copy.styledWhyLeftRing
}

// ── All retired ─────────────────────────────────────────────────────────────────────────────────────────────────

type Retired = Extract<HeadlineReading, { kind: 'retired' }>

function retiredWords(r: Retired, host: HeadlineHost, figures: Figures): RuledWords {
  const rule = styleName(r.style)
  const count = countText(r.ruled)
  const against = againstOf(r.state, r, figures)
  const lead = slots.styledLead(ruledWord(r), rule, count, against)
  const full = priceText({ ...r, dateGained: false }, r.draft, 'full', figures)
  return {
    kind: 'ruled',
    ruledLead: host.kind === 'snapshot' ? slots.styledBasis(rule, count, against) : lead,
    price: host.kind !== 'tabs' ? full : figures === 'widest' ? null : priceText({ ...r, dateGained: false }, r.draft, 'row', figures),
    pointer: host.kind === 'tabs' && full === null ? spendingPointer(host, rule) : null,
    edge: null,
    earlier: null,
    essentials: null,
    // Snapshot's sentence under its ring already gives the count without the style.
    ring: { row: isProbability(host) ? rowText(r.entered, rule, figures) : null, price: null },
    spoken: sentences(lead, full),
  }
}

/** What the household can read where no price is owed: a lower count, or nobody below the plan. */
function spendingPointer(host: Extract<HeadlineHost, { kind: 'tabs' }>, rule: string): string {
  if (host.planHalf === 'none') return slots.probabilityRuleSpendingWhere(rule, host.tab === 'probability' ? 'noHalfHere' : 'noHalf')
  return host.tab === 'probability' ? slots.styledSpendingUnderRing(rule, host.planHalf) : slots.probabilityRuleSpendingWhere(rule, 'elsewhere')
}

function againstOf(state: RetiredHeadlineState, r: RuledPair, figures: Figures): StyledAgainst {
  const gap = runOutGap(r.facts)
  const wide = figures === 'widest'
  switch (state) {
    case 'same':
      return wide ? { kind: 'same-run-outs', n: 99, more: false } : gap === 0 ? { kind: 'same' } : { kind: 'same-run-outs', n: Math.abs(gap), more: gap > 0 }
    case 'ceiling':
      // The two counts part at a whole 1 of 100, as the two run-out shares do, so they print alike only where the plan as
      // entered sits on the half: 50 run-outs in 2,000 prints 3 of 100 under "better than 9 of 10", and so do 51 under 9.
      return { kind: 'ceiling', n: gap > 0 && !wide ? gap : null }
    case 'higher':
    case 'lower':
      return { kind: 'differs', without: countText(r.entered) }
  }
}

// ── Still working ───────────────────────────────────────────────────────────────────────────────────────────────

type Typed = Extract<HeadlineReading, { kind: 'working'; state: 'typed' }>
type Working = Exclude<Extract<HeadlineReading, { kind: 'working' }>, Typed>

/** Read at a stop they typed: the retired plan's sentence, its count against the one without the style, at that stop. The
 *  price stands under it, as under a date; no note about a date follows. */
function typedWords(r: Typed, { host, planClockYears }: HeadlineContext, figures: Figures): RuledWords {
  const rule = styleName(r.style)
  const word = outcomeWord(r.outcomeState, 'style')
  // The engine never hands a typed track with no reading: every state it can carry has its word.
  if (word === null) throw new Error('headlineWords: a typed stop with no outcome word')
  const passedStop = stopPassedOf(r.draft)?.year
  const passed = passedStopYear(r.stop.offsetYears, { ...clockOf(r.draft, planClockYears), ...(passedStop !== undefined ? { passedStop } : {}) })
  const lead = slots.typedStyledLead(word, rule, countText(r.ruled), passed, againstOf(r.against, r, figures))
  const priceAt = (seat: PriceSeat): string | null => priceText({ ...r, dateGained: false }, r.draft, seat, figures)
  return {
    kind: 'ruled',
    ruledLead: lead,
    price: priceAt(host.kind === 'tabs' ? 'line' : 'full'),
    pointer: null,
    edge: null,
    earlier: null,
    essentials: null,
    ring: { row: isProbability(host) ? rowText(r.entered, rule, figures) : null, price: null },
    spoken: sentences(lead, priceAt('full')),
  }
}

function workingWords(r: Working, { host, planClockYears }: HeadlineContext, figures: Figures): RuledWords {
  const rule = styleName(r.style)
  const seat: PriceSeat = host.kind === 'tabs' ? 'line' : 'full'
  const under = underDate(r, rule, seat, figures)
  // With no date the lead gives no count, so the price stands with the count, under the ring (S1).
  const noDate = r.state === 'neither' || r.state === 'none-with'
  const essentials = r.essentials === null ? null : floorLineText(r.essentials, r.windowYears, clockOf(r.draft, planClockYears))
  // Snapshot prints the count without the style under its ring only where nothing above it gives one (S6).
  const row = isProbability(host) || (host.kind === 'snapshot' && (r.state === 'later' || noDate || under.givesRunOuts))
  return {
    kind: 'ruled',
    ruledLead: dateLead(r, rule, planClockYears, host.kind === 'ringless', figures),
    price: under.text,
    pointer: null,
    edge: r.edge ? slots.dateWindowEdgeNote(lastYearOf(r)) : null,
    earlier: earlierNote(r, rule, seat, planClockYears, isProbability(host), figures),
    essentials,
    ring: {
      row: row ? rowText(r.entered, rule, figures) : null,
      price: noDate && (isProbability(host) || host.kind === 'snapshot') ? priceText({ ...r, dateGained: false }, r.draft, 'full', figures) : null,
    },
    spoken: sentences(dateLead(r, rule, planClockYears, true, figures), underDate(r, rule, 'full', figures).text, essentials),
  }
}

function dateLead(r: Working, rule: string, planClockYears: number, withOdds: boolean, figures: Figures): string {
  const other = r.enteredOffset === null ? null : datePhrase(r.enteredOffset, clockOf(r.draft, planClockYears))
  if (r.state === 'neither' || r.state === 'none-with') return slots.styledNoDateLead(lastYearOf(r), rule, other)
  const without: StyledDateWithout = r.state === 'same' ? { kind: 'same' } : other === null ? { kind: 'none', lastYear: lastYearOf(r) } : { kind: 'other', date: other }
  const odds = !withOdds ? null : figures === 'widest' ? slots.withOddsAtCeiling() : oddsText(r.ruled)
  return slots.styledDateLead(dateClaim(r, planClockYears, figures), rule, odds, without)
}

/** The style's date as a reader meets it, by the same split as `heroLead`: offset 0 is today on any plan clock. */
function dateClaim(r: Working, planClockYears: number, figures: Figures): StyledDateClaim {
  const offset = r.stop.offsetYears
  const year = r.draft.startCalendarYear + offset
  if (figures === 'widest') return { kind: 'ahead', claim: slots.dateInYearsAnchored(r.windowYears, year) }
  if (offset === 0) return { kind: 'ahead', claim: copy.dateFreeToday }
  if (offsetHasPassed(offset, planClockYears)) return { kind: 'past', year }
  if (offset === planClockYears) return { kind: 'now', year }
  return { kind: 'ahead', claim: slots.dateInYearsAnchored(offset - planClockYears, year) }
}

/** The element under the date: the price, then what that stop year reads without the style, or on one date with one count
 *  both ways the run-outs that still differ (S6: `givesRunOuts`). Nothing follows a later date's price, and a lead with no
 *  date has its price under the ring. */
function underDate(r: Working, rule: string, seat: PriceSeat, figures: Figures): { readonly text: string | null; readonly givesRunOuts: boolean } {
  if (r.state === 'neither' || r.state === 'none-with') return { text: null, givesRunOuts: false }
  const price = priceText({ ...r, dateGained: gainsDate(r.state) }, r.draft, seat, figures)
  if (r.state === 'later') return { text: price, givesRunOuts: false }
  const year = r.draft.startCalendarYear + r.stop.offsetYears
  // As the sentence says it, from the side without the style.
  const gap = -runOutGap(r.facts)
  const givesRunOuts = r.state === 'same' && countText(r.ruled) === countText(r.entered) && gap !== 0
  // A date the style gains is a year the plan as entered has not held by, so its odds there are held at 9 of 10, never the
  // top words: those would hold a second line under every such date.
  const without =
    figures === 'widest'
      ? slots.styledStopWithout(year, rule, r.state === 'same' ? slots.withOddsAtCeiling() : slots.withOdds(slots.xOfTen(9)))
      : givesRunOuts
        ? slots.styledRunOutsWithout(rule, Math.abs(gap), gap > 0)
        : slots.styledStopWithout(year, rule, oddsText(r.entered))
  return { text: sentences(price, without), givesRunOuts }
}

/** S8's opening sentence, for its two homes (the note under the date, and a dipped bar on Odds by stop year): the stop
 *  years that clear with the style, and the ones after them that don't. `years`: read at the host's own plan clock. */
export function earlierLine(draft: PricedDraft, years: EarlierStopYears, rule: string): string {
  const yearOf = (offset: number): number => draft.startCalendarYear + offset
  return slots.styledEarlier(slots.styledYearList(years.clear.map(yearOf), 'and'), slots.styledYearList(years.miss.map(yearOf), 'or'), rule)
}

/** S8: the earlier years that clear with the style, what the first of them costs and what it reads without the style, and
 *  on Probability why later years miss. With none, a later or missing date keeps the sentence that its odds take longer. On
 *  a plan opened in a later year the years that have passed are left out, and where none is left nothing is said: the years
 *  did clear, so "take longer" would be false. */
function earlierNote(r: Working, rule: string, seat: PriceSeat, planClockYears: number, withCause: boolean, figures: Figures): string | null {
  if (r.earlier === null) return r.state === 'later' ? slots.probabilityRuleDateLaterNoCause(rule) : r.state === 'none-with' ? slots.probabilityRuleDateNoneNoCause(rule, lastYearOf(r)) : null
  const years = earlierStopYears(r, planClockYears)
  if (years === null) return null
  const { first, cause } = years
  const at = r.draft.startCalendarYear + first.offsetYears
  const price = yearPrice({ ...first, dateGained: false }, r.draft, at, seat, figures)
  return sentences(
    earlierLine(r.draft, years, rule),
    price,
    slots.styledEarlierWithout(rule, figures === 'widest' ? slots.xOfTenAtCeiling() : countText(first.entered), price === null ? at : null),
    cause !== null && withCause ? slots.styledEarlierCause(rule, cause) : null,
  )
}

// ── Small readers ───────────────────────────────────────────────────────────────────────────────────────────────

const isProbability = (host: HeadlineHost): boolean => host.kind === 'tabs' && host.tab === 'probability'

/** The last year B9 tried for the answered plan's date. */
const lastYearOf = (r: { readonly draft: ScenarioDraft; readonly windowYears: number }): number => lastYearTried(r.draft.startCalendarYear, r.windowYears)

/** The answered plan's own clock: its build year, and how far today is past it. */
const clockOf = (draft: ScenarioDraft, planClockYears: number) => ({ startCalendarYear: draft.startCalendarYear, yearsSincePlanBuilt: planClockYears })

/** A count of futures that run out, in 100, as its share prints. */
const printedRunOuts = (runOuts: number, futures: number): number => printedShare(futuresOf(runOuts, futures))

/** How many more futures in 100 run out with the style than without it (fewer, where negative), as the two shares print. */
const runOutGap = (f: SpendingRuleFacts): number => printedRunOuts(f.runOuts, f.futures) - printedRunOuts(f.runOuts - f.lostFutures + f.savedFutures, f.futures)

/** The same difference between two readings with the style (S6's arithmetic): how many more futures in 100 run out on `b`
 *  than on `a` (fewer, where negative), as each one's run-out share prints, so it agrees with both. */
export const runOutsApart = (a: SpendingRuleFacts, b: SpendingRuleFacts): number => printedRunOuts(b.runOuts, b.futures) - printedRunOuts(a.runOuts, a.futures)

function ruledWord(r: Retired): string {
  const word = r.ruled.kind === 'headline' ? outcomeWord(r.ruled.headline.outcomeState, 'style') : null
  // `headlineReadingFor` hands a retired pair only where both readings print a count, and every such state has its word.
  if (word === null) throw new Error('headlineWords: a retired reading with no word')
  return word
}

/** A reading's count on the "X of 10" frame, with no hedge ("9 of 10", "better than 9 of 10"). */
function countText(r: WhatIfReading): string {
  const count = countWords(r)
  if (count === null) throw new Error('headlineWords: a reading with no count')
  return count
}

/** A stop year's odds ("about 9 of 10 futures"). */
const oddsText = (r: WhatIfReading): string => (r.kind === 'offset' ? dateOddsText(r.reading.quantizedLowerBound) : countText(r))

const rowText = (entered: WhatIfReading, rule: string, figures: Figures): string => slots.styledRow(rule, figures === 'widest' ? slots.xOfTenAtCeiling() : countText(entered))

const priceText = (p: PricedReading, draft: PricedDraft, seat: PriceSeat, figures: Figures, base: PriceBase = 'plan', pick: PriceFormPick = 'first'): string | null =>
  priceOwed(p) ? slots.styledPrice(priceForm(p.facts, draft, seat, figures, pick), seat, base) : null

/** A price's form at the figures asked for. Widest keeps the reading's own form: the longest form there is would hold a
 *  second line under every date, blank on every plan measured. */
function priceForm(facts: SpendingRuleFacts, draft: PricedDraft, seat: PriceSeat, figures: Figures, pick: PriceFormPick = 'first'): StyledPriceForm {
  const p = stylePriceForm(facts, draft, seat, pick)
  if (figures === 'own') return p
  const wide = (s: StyledShare): StyledShare => (s.kind === 'about' ? { kind: 'about', n: 99 } : s)
  const share = shareOfPlan(0.99)
  const years = 99
  switch (p.form) {
    case 'typical-low':
      return { ...p, share, low: wide(p.low), level: share }
    case 'typical-limit':
      return { ...p, share, atLimit: wide(p.atLimit), years }
    case 'typical-below':
      return { ...p, share, below: wide(p.below) }
    case 'below-low':
      return { ...p, below: wide(p.below), low: wide(p.low), level: share }
    case 'below-cut':
      return { ...p, below: wide(p.below), cut: wide(p.cut) }
    case 'below-limit':
    case 'below-limit-part':
      return { ...p, below: wide(p.below), atLimit: wide(p.atLimit), years }
    case 'below':
      return { ...p, below: wide(p.below) }
    case 'cut-limit':
      return { ...p, cut: wide(p.cut), atLimit: wide(p.atLimit), years }
  }
}

/** Every form a style's price can take on this plan, each at its widest figures. */
function widestForms(style: SpendingStyleKind, draft: PricedDraft, seat: PriceSeat): readonly StyledPriceForm[] {
  const about: StyledShare = { kind: 'about', n: 99 }
  // Its widest words differ by voice: "more than 99 of 100" in full, "about 99 of 100" beside the strip's "over 99 of 100".
  const most: StyledShare = seat === 'full' ? { kind: 'more' } : about
  const budget = budgetGoverns(draft.budget)
  const years = 99
  if (style === 'floor-and-ceiling') {
    const limits: readonly StyledLimit[] = [
      { kind: 'lower', share: settingShare(1 - (lowerShareOf(draft) ?? 0)) },
      { kind: 'essentials', budget },
      { kind: 'either', budget },
    ]
    return limits.map((limit) => ({ form: 'cut-limit', cut: most, atLimit: about, limit, years }))
  }
  const names = driftNamesOf(draft.people)
  const whens = seat === 'full' ? ([0, 1] as const).filter((person) => person === 0 || names.secondName !== null).map((person) => driftWhen(names, { person, age: 90 })) : [slots.styledInYear(draft.startCalendarYear)]
  const typical = { share: shareOfPlan(0.99), when: longest(whens) }
  const limited = { atLimit: most, limit: { kind: 'essentials', budget } as const, years }
  return [
    { form: 'typical-low', ...typical, low: most, level: typical.share },
    { form: 'typical-limit', ...typical, ...limited },
    { form: 'typical-below', ...typical, below: most },
    { form: 'below-low', below: most, low: most, level: typical.share },
    { form: 'below-cut', below: most, cut: most },
    { form: 'below-limit', below: most, ...limited },
    // The like-for-like form (council P's Q2): never wider than `below-limit` (its part is "N of them" only beside an
    // "about"), held here so a reserve can never lose it.
    { form: 'below-limit-part', below: most, ...limited },
  ]
}

/** The forms left where the 1-in-10 future never goes below the plan ({@link stylePriceForm}), each at its widest: fewer than
 *  1 in 10 futures have a year below it, so "fewer than 1 of 100" is the widest count. Guardrails' is that count alone;
 *  Floor and Ceiling's keeps its count of cuts and the limit. */
function neverBelowForms(style: SpendingStyleKind, draft: PricedDraft, seat: PriceSeat): readonly StyledPriceForm[] {
  const few: StyledShare = { kind: 'fewer' }
  if (style === 'guardrails') return [{ form: 'below', below: few }]
  return widestForms(style, draft, seat).map((form) => (form.form === 'cut-limit' ? { ...form, cut: few, atLimit: few } : form))
}

const longest = (forms: readonly string[]): string => forms.reduce((a, b) => (b.length > a.length ? b : a), '')

/** The sentences that stand, one after another, or null where none does. */
function sentences(first: string, ...rest: readonly (string | null)[]): string
function sentences(...all: readonly (string | null)[]): string | null
function sentences(...all: readonly (string | null)[]): string | null {
  const said = all.filter((s): s is string => s !== null)
  return said.length === 0 ? null : said.join(' ')
}
