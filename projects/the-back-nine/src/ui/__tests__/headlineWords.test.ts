/**
 * The headline on the spending style: the reading that decides the state (`headlineReadingFor`), and the one composer every
 * host's words come from (`headlineWords.ts`). Every expected sentence is typed by hand from the rulings
 * (`docs/decisions/spending-rule-council-headline.md`, S1 to S27), over the recorded households of `styledAnswers.ts`; none
 * is built by calling a slot or the composer.
 */
import { describe, expect, it } from 'vitest'
import { carriedWorkingYearLeftOver, workingYearsContribute } from '@intake/intakeMap'
import { stopYearsOf } from '@intake/stopYears'
import type { ModelAnswer } from '@store/memoryModel'
import type { SpendingRuleFacts } from '@shared/model'
import { headlineReserve, headlineWords, priceOwed, stylePrice, stylePriceForm, stylePriceReserve, type HeadlineHost, type RuledWords } from '../headlineWords'
import { outcomeWord } from '../outcomeStates'
import { readingCount } from '../readingCount'
import { ringFace } from '../ringReading'
import { headlineReadingFor, planReadingFor, type HeadlineReading, type WhatIfReading } from '../workbench/whatIfRun'
import { RETIRED_SAID, STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING, UNSTYLED, WORKING_SAID, type StyledAnswer } from './styledAnswers'

const PROBABILITY: HeadlineHost = { kind: 'tabs', tab: 'probability', planHalf: 'right' }
const OTHER_TAB: HeadlineHost = { kind: 'tabs', tab: 'other', planHalf: 'right' }
const SNAPSHOT: HeadlineHost = { kind: 'snapshot' }
const RINGLESS: HeadlineHost = { kind: 'ringless' }
const HOSTS = [PROBABILITY, OTHER_TAB, SNAPSHOT, RINGLESS]

const TODAY = { lead: 'Today’s own words' }

const reading = (answer: ModelAnswer): HeadlineReading => {
  const r = headlineReadingFor(answer)
  if (r === null) throw new Error('[test setup] no reading')
  return r
}
const ruled = (f: StyledAnswer, host: HeadlineHost, planClockYears = 0): RuledWords => {
  const w = headlineWords(reading(f.answer), { host, planClockYears }, TODAY)
  if (w.kind !== 'ruled') throw new Error(`${f.name}: ${w.kind}`)
  return w
}
const pairOf = (f: StyledAnswer) => {
  const r = reading(f.answer)
  if (r.kind !== 'retired' && r.kind !== 'working') throw new Error(`${f.name}: ${r.kind}`)
  return r
}
const countOf = (r: WhatIfReading): string => {
  const c = readingCount(r)!
  return c.ceiling ? 'better than 9 in 10' : `${c.n} of 10`
}

const RETIRED: Record<string, StyledAnswer> = STYLED_RETIRED
const WORKING: Record<string, StyledAnswer> = STYLED_WORKING

describe('headlineReadingFor: one state, decided once', () => {
  it.each(Object.entries({ ...RETIRED, ...Object.fromEntries(Object.entries(WORKING).map(([k, v]) => [`working ${k}`, v])) }))('%s: its state, both counts, the stop years and the price owed', (_key, f) => {
    const r = pairOf(f)
    expect(r.state, f.name).toBe(f.expect.state)
    expect([countOf(r.ruled), countOf(r.entered)], f.name).toEqual([f.expect.count, f.expect.without])
    // The style's count is its own: never the plan as entered's under another name.
    if (f.answer.kind === 'date' && f.answer.outcome.kind === 'dates') {
      const years = stopYearsOf(f.answer.outcome)
      if (years.kind !== 'years' || r.kind !== 'working') throw new Error('[test setup] no years')
      expect([r.draft.startCalendarYear + r.stop.offsetYears, r.draft.startCalendarYear + years.entered.offsetYears], f.name).toEqual([f.expect.year, f.expect.enteredYear])
      expect(r.ruled, 'read at the headline’s own stop year').toMatchObject({ kind: 'offset', track: 'full', reading: { offsetYears: r.stop.offsetYears } })
    } else {
      expect([f.expect.year, f.expect.enteredYear], f.name).toEqual([null, null])
    }
    const priced = { ...r, dateGained: r.kind === 'working' && (r.state === 'sooner' || r.state === 'only-with') }
    expect(stylePrice(priced, r.draft, 'full'), f.name).toBe(f.expect.price)
    if (f.expect.form !== null) expect(stylePriceForm(r.facts, r.draft, 'full').form, f.name).toBe(f.expect.form)
  })

  it('the two curves part on every household whose counts do, so a ring that read the wrong one would print another count', () => {
    for (const f of Object.values(WORKING)) {
      const a = f.answer
      if (a.kind !== 'date' || a.outcome.kind !== 'dates' || a.outcome.rule?.kind !== 'read') throw new Error(f.name)
      expect(a.outcome.rule.track.curve.map((c) => c.quantizedLowerBound), f.name).not.toEqual(a.outcome.lifestyle.curve.map((c) => c.quantizedLowerBound))
    }
  })

  it('an answer that stays as entered carries today’s own reading, its stop year unmoved', () => {
    for (const f of Object.values(STYLED_ENTERED)) {
      const r = reading(f.answer)
      if (r.kind !== 'entered') throw new Error(`${f.name}: ${r.kind}`)
      expect(r.why === 'essentials' ? r.why : r.cause, f.name).toBe(f.expect.why)
      expect(r.entered, f.name).toEqual(planReadingFor(f.answer))
      expect(countOf(r.entered), f.name).toBe(f.expect.count)
      expect(r.entered.kind === 'offset' ? r.draft.startCalendarYear + r.entered.reading.offsetYears : null, f.name).toBe(f.expect.year)
    }
  })

  it('no style: nothing but that; and no answer, no reading', () => {
    expect(reading(UNSTYLED.retired)).toEqual({ kind: 'today' })
    expect(reading(UNSTYLED.working)).toEqual({ kind: 'today' })
    expect(headlineReadingFor({ kind: 'pending' })).toBeNull()
    const a = STYLED_WORKING.sooner.answer
    if (a.kind !== 'date') throw new Error('[test setup]')
    expect(headlineReadingFor({ ...a, outcome: { kind: 'cancelled' } }), 'a search that found no dates').toBeNull()
  })

  it('a stop year the engine handed no facts for is not read, never priced at nothing', () => {
    const a = STYLED_WORKING.sooner.answer
    if (a.kind !== 'date' || a.outcome.kind !== 'dates' || a.outcome.rule?.kind !== 'read') throw new Error('[test setup]')
    const short = { ...a, outcome: { ...a.outcome, rule: { ...a.outcome.rule, facts: a.outcome.rule.facts.slice(0, 7) } } }
    expect(reading(short)).toMatchObject({ kind: 'entered', why: 'unread', cause: 'failed' })
  })

  it('still working, the reading carries the style’s whole curve, each stop year with its own facts; one year with none leaves the style unread', () => {
    const a = STYLED_WORKING.sooner.answer
    if (a.kind !== 'date' || a.outcome.kind !== 'dates' || a.outcome.rule?.kind !== 'read') throw new Error('[test setup]')
    const rule = a.outcome.rule
    const r = pairOf(STYLED_WORKING.sooner)
    if (r.kind !== 'working') throw new Error('[test setup]')
    expect(r.track).toBe(rule.track)
    expect(r.curve.map((y) => y.offsetYears)).toEqual(rule.track.curve.map((c) => c.offsetYears))
    r.curve.forEach((y, i) => {
      expect(y.facts, `offset ${i}`).toBe(rule.facts[i])
      expect(y.ruled).toMatchObject({ kind: 'offset', reading: rule.track.curve[i] })
      expect(y.entered).toMatchObject({ kind: 'offset', reading: a.outcome.kind === 'dates' ? a.outcome.lifestyle.curve[i] : undefined })
    })
    // The headline year (2033, offset 7) keeps its facts; the window's last year has none.
    const last = { ...a, outcome: { ...a.outcome, rule: { ...rule, facts: rule.facts.slice(0, -1) } } }
    expect(reading(last)).toMatchObject({ kind: 'entered', why: 'unread', cause: 'failed' })
  })
})

describe('all retired: the lead, its price, the row under the ring, and speech', () => {
  it.each(Object.keys(STYLED_RETIRED) as (keyof typeof STYLED_RETIRED)[])('%s', (key) => {
    const f = RETIRED[key]!
    const said = RETIRED_SAID[key]
    const rule = key === 'higherFloorCeiling' || key === 'higherBothLimits' || key === 'sameAlike' || key === 'sameAtEssentials' ? 'Floor and Ceiling' : 'Guardrails'
    for (const host of [PROBABILITY, OTHER_TAB]) {
      const w = ruled(f, host)
      expect([w.ruledLead, w.price], f.name).toEqual([said.lead, said.row])
    }
    const pinned = ruled(f, RINGLESS)
    expect([pinned.ruledLead, pinned.price, pinned.ring], f.name).toEqual([said.lead, f.expect.price, { row: null, price: null }])
    expect(ruled(f, PROBABILITY).ring, f.name).toEqual({ row: `Without ${rule}: ${f.expect.without}`, price: null })
    // Speech is the page's lead and price, whole, and one string whoever composes it.
    for (const host of HOSTS) expect(ruled(f, host).spoken, f.name).toBe(f.expect.price === null ? said.lead : `${said.lead} ${f.expect.price}`)
  })

  it('Snapshot says the same under its ring, with no grade of its own', () => {
    expect(ruled(STYLED_RETIRED.higher, SNAPSHOT)).toMatchObject({
      ruledLead: 'With your Guardrails, the money lasts in 9 of 10 futures. Without it, in 7 of 10.',
      price: 'The cost is less spending: typically 85% of your plan when Alex is 90; about 18 in 100 fall to your essentials, typically for 9 years.',
      ring: { row: null, price: null },
    })
    expect(ruled(STYLED_RETIRED.sameFewer, SNAPSHOT).ruledLead).toBe('With your Guardrails, the money lasts in 9 of 10 futures, as without it, but about 10 in 100 fewer run out.')
    expect(ruled(STYLED_RETIRED.ceiling, SNAPSHOT)).toMatchObject({
      ruledLead: 'With your Guardrails, the money lasts in 9 of 10 futures. About 14 in 100 more run out of money than without it.',
      price: null,
    })
  })

  it('where no price is owed, the tabs’ row says where to read what the style does, and it points at a ring that is there', () => {
    const at = (key: 'lower' | 'ceiling' | 'failing', host: HeadlineHost) => ruled(STYLED_RETIRED[key], host).pointer
    for (const key of ['lower', 'ceiling', 'failing'] as const) {
      expect(at(key, OTHER_TAB)).toBe('What Guardrails does to spending is on the Probability tab.')
      expect(at(key, PROBABILITY)).toBe('What Guardrails does to spending is under your plan’s ring.')
      // Your plan on the left, under a picker that says "New what-if"; and on neither half.
      expect(at(key, { kind: 'tabs', tab: 'probability', planHalf: 'left' })).toBe('What Guardrails does to spending is under the ring that reads your plan.')
      expect(at(key, { kind: 'tabs', tab: 'other', planHalf: 'left' })).toBe('What Guardrails does to spending is on the Probability tab.')
      expect(at(key, { kind: 'tabs', tab: 'probability', planHalf: 'none' })).toBe('What Guardrails does to spending shows with Your plan picked on the right.')
      expect(at(key, { kind: 'tabs', tab: 'other', planHalf: 'none' })).toBe('What Guardrails does to spending is on Probability, with Your plan on the right.')
      expect([at(key, SNAPSHOT), at(key, RINGLESS)]).toEqual([null, null])
    }
    for (const host of HOSTS) expect(ruled(STYLED_RETIRED.higher, host).pointer, 'a priced row points nowhere').toBeNull()
  })
})

const joined = (...parts: readonly (string | null | undefined)[]): string | null => {
  const said = parts.filter((p): p is string => typeof p === 'string')
  return said.length === 0 ? null : said.join(' ')
}

describe('still working: the date lead, the element under it, and speech', () => {
  it.each(Object.keys(STYLED_WORKING) as (keyof typeof STYLED_WORKING)[])('%s', (key) => {
    const f = WORKING[key]!
    const said = WORKING_SAID[key]
    const noDate = f.expect.state === 'neither' || f.expect.state === 'none-with'
    const under = noDate ? null : joined(f.expect.price, said.after)
    const pinned = ruled(f, RINGLESS)
    expect([pinned.ruledLead, pinned.price, pinned.essentials, pinned.ring], f.name).toEqual([said.lead, under, said.essentials ?? null, { row: null, price: null }])
    // A host with a ring leaves the odds to it.
    const ringed = said.lead.replace(/ \((about|better)[^)]*\)/, '')
    for (const host of [PROBABILITY, OTHER_TAB, SNAPSHOT]) expect(ruled(f, host).ruledLead, f.name).toBe(ringed)
    for (const host of [PROBABILITY, OTHER_TAB]) expect(ruled(f, host).price, f.name).toBe(joined(said.line, said.after))
    expect(ruled(f, SNAPSHOT).price, f.name).toBe(under)
    for (const host of HOSTS) expect(ruled(f, host).spoken, f.name).toBe(joined(said.lead, under, said.essentials))
  })

  it('the whole of one, as a listener gets it (`dateguardrails`)', () => {
    expect(ruled(STYLED_WORKING.sooner, RINGLESS).spoken).toBe(
      'Your fuck-off date is about 7 years out — around 2033, with your Guardrails (about 9 of 10 odds). Without it, around 2035. The cost is less spending: typically 86% of your plan when Alex is 90; about 26 in 100 fall to your essentials, typically for 11 years. Stopping in 2033 without Guardrails: about 8 of 10 odds.',
    )
  })

  it('the count without the style: always under Probability’s ring; on Snapshot only where nothing above it gives one', () => {
    for (const [key, f] of Object.entries(WORKING)) {
      const rule = key.endsWith('FloorCeiling') || key === 'sameMore' || key === 'sameAlike' || key === 'onlyWithEdge' ? 'Floor and Ceiling' : 'Guardrails'
      const row = `Without ${rule}: ${f.expect.without}`
      expect(ruled(f, PROBABILITY).ring.row, f.name).toBe(row)
      expect(ruled(f, OTHER_TAB).ring, f.name).toEqual({ row: null, price: null })
      // Later, none with and neither give no odds in words; on one date, the run-outs take their place.
      const bare = ['later', 'laterEven', 'noneWith', 'noneWithGap', 'neither', 'neitherFloorCeiling', 'neitherEarlier', 'neitherLower', 'sameEveryFuture', 'sameFewer', 'sameMore'].includes(key)
      expect(ruled(f, SNAPSHOT).ring.row, f.name).toBe(bare ? row : null)
    }
  })

  it('with no date the price stands under the ring, in the full voice, and nowhere that prints no count', () => {
    for (const key of ['neither', 'neitherFloorCeiling', 'neitherEarlier'] as const) {
      const f = STYLED_WORKING[key]
      for (const host of [PROBABILITY, SNAPSHOT]) expect(ruled(f, host).ring.price, f.name).toBe(f.expect.price)
      for (const host of HOSTS) expect(ruled(f, host).price, f.name).toBeNull()
    }
    for (const key of ['neitherLower', 'noneWith', 'noneWithGap'] as const) for (const host of HOSTS) expect(ruled(STYLED_WORKING[key], host).ring.price, key).toBeNull()
  })

  it('the style’s date at the window’s last year says no later year confirms it; no other state does', () => {
    for (const [key, f] of Object.entries(WORKING)) {
      expect(ruled(f, SNAPSHOT).edge, f.name).toBe(key === 'onlyWithEdge' || key === 'onlyWithEarlier' ? 'This is as far out as the window reaches, at the edge of what the math can confirm.' : null)
    }
  })
})

describe('which count of cuts the price prints', () => {
  it('every future that takes a cut, the ones first cut after a death among them, never the smaller count from before one', () => {
    // `paofftrackone`'s own run, of 2,000 futures: 746 take a cut at any time (37.3, about 37), 697 of them before a death
    // (34.9, about 35). The fixture's row records the first count alone, so the second is set here by hand.
    const { draft, ...pair } = pairOf(STYLED_RETIRED.higherHalfRanOut)
    const price = stylePrice({ ...pair, dateGained: false, facts: { ...pair.facts, cutFutures: 697, afterDeathCutFutures: 96 } }, draft, 'full')
    expect(price).toBe('The cost is less spending: about 85 in 100 have a year below your plan; about 37 in 100 take a cut.')
  })
})

describe('earlier years that clear with the style (S8)', () => {
  const CAUSE = 'With more years of saving, more futures run out after Guardrails raises their spending above your plan.'
  // W11 of the U11 cold read: where the working years put nothing into the accounts (`dateborder`: no deposit, no match,
  // and its left-over pay not kept), "more years of saving" is false, and the cause names the later stop alone.
  const CAUSE_STOP = 'With a later stop, more futures run out after Guardrails raises their spending above your plan.'
  const SAID = {
    // 2026's price stands alone: of that year's tenth, 1,351 of 16,000 futures have a year below the plan, about 8 in 100,
    // so "10 of them" would claim futures the first count never held.
    later:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2026 and 2027 reads 9 of 10 or better with your Guardrails; stopping in 2028 to 2031 doesn’t. Stopping in 2026 comes with less spending: about 53 in 100 have a year below your plan. Without Guardrails it reads 9 of 10.',
    noneWith:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2029 to 2034 reads 9 of 10 or better with your Guardrails; stopping in 2035 or 2036 doesn’t. Stopping in 2029 comes with less spending: typically 81% of your plan when Alex is 90; about 21 in 100 fall to what can’t be cut, typically for 5 years. Without Guardrails it reads 4 of 10.',
    noneWithGap:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2031, 2032 and 2034 reads 9 of 10 or better with your Guardrails; stopping in 2033, 2035 or 2036 doesn’t. Stopping in 2031 comes with less spending: typically 89% of your plan when Alex is 90; about 21 in 100 fall to what can’t be cut, typically for 13 years. Without Guardrails it reads 7 of 10.',
    neitherEarlier:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2032 to 2034 reads 9 of 10 or better with your Guardrails; stopping in 2035 or 2036 doesn’t. Stopping in 2032 comes with less spending: typically 74% of your plan when Alex is 90; about 39 in 100 fall to what can’t be cut, typically for 12 years. Without Guardrails it reads 6 of 10.',
    neitherLower:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2032 reads 9 of 10 or better with your Guardrails; stopping in 2033 to 2036 doesn’t. Stopping in 2032 comes with less spending: typically 90% of your plan when Alex is 90; about 21 in 100 fall to what can’t be cut, typically for 12 years. Without Guardrails it reads 7 of 10.',
    onlyWithEarlier:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2031 to 2034 reads 9 of 10 or better with your Guardrails; stopping in 2035 doesn’t. Stopping in 2031 comes with less spending: typically 75% of your plan when Alex is 90; about 39 in 100 fall to what can’t be cut, typically for 13 years. Without Guardrails it reads 5 of 10.',
    soonerEarlier:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2026 and 2027 reads 9 of 10 or better with your Guardrails; stopping in 2028 to 2030 doesn’t. Stopping in 2026 comes with less spending: about 69 in 100 have a year below your plan; about 50 in 100 take a cut. Without Guardrails it reads 9 of 10.',
    sameFewer:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2026 and 2027 reads 9 of 10 or better with your Guardrails; stopping in 2028 to 2030 doesn’t. Stopping in 2026 comes with less spending: about 69 in 100 have a year below your plan; about 50 in 100 take a cut. Without Guardrails it reads 9 of 10.',
    sameMore:
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2026 to 2029 reads 9 of 10 or better with your Floor and Ceiling; stopping in 2030 doesn’t. Stopping in 2026 comes with less spending: about 68 in 100 are cut, 38 of them to 85% of your plan, typically for 2 years. Without Floor and Ceiling it reads 9 of 10.',
  } satisfies Partial<Record<keyof typeof STYLED_WORKING, string>>

  it('names the years that clear, the ones that miss, and the first one’s price and count without it, on every host', () => {
    for (const [key, f] of Object.entries(WORKING)) {
      const said: string | undefined = (SAID as Record<string, string>)[key]
      const none = key === 'laterEven' ? 'With Guardrails, your plan’s odds take longer to get as good.' : null
      for (const host of [SNAPSHOT, RINGLESS]) expect(ruled(f, host).earlier, f.name).toBe(said ?? none)
    }
  })

  it('the cause only on Probability, and only where the style’s date is later or missing: `dip`’s years dip for another reason', () => {
    const strip = (key: keyof typeof STYLED_WORKING, host: HeadlineHost) => ruled(STYLED_WORKING[key], host).earlier!
    expect(strip('noneWith', PROBABILITY)).toBe(
      `A date needs its year and every later one to read 9 of 10 or better. Stopping in 2029 to 2034 reads 9 of 10 or better with your Guardrails; stopping in 2035 or 2036 doesn’t. Stopping in 2029 comes with less spending: typically 81% of plan in 2058; about 21 in 100 fall to what can’t be cut, typically for 5 years. Without Guardrails it reads 4 of 10. ${CAUSE_STOP}`,
    )
    for (const key of ['later', 'noneWithGap', 'neitherEarlier', 'neitherLower'] as const) expect(strip(key, PROBABILITY).endsWith(` ${CAUSE}`), key).toBe(true)
    // Keyed on the run's own two deposit reads (`buildDateInput`'s): every household above but `dateborder` puts money in.
    for (const key of ['later', 'noneWithGap', 'neitherEarlier', 'neitherLower', 'noneWith'] as const) {
      const { draft: d } = reading(STYLED_WORKING[key].answer) as Extract<HeadlineReading, { kind: 'working' }>
      expect(workingYearsContribute(d) || carriedWorkingYearLeftOver(d) !== undefined, key).toBe(key !== 'noneWith')
    }
    // The run's own gate is open on three of these (more of the lost futures had spent above the plan), and still none says it.
    for (const key of ['soonerEarlier', 'onlyWithEarlier', 'sameFewer', 'sameMore'] as const) expect(strip(key, PROBABILITY), key).not.toMatch(/With (more years of saving|a later stop)/)
    for (const key of Object.keys(SAID) as (keyof typeof SAID)[]) expect(strip(key, OTHER_TAB), key).not.toMatch(/With (more years of saving|a later stop)/)
  })

  it('no price at that first year, its count lower with the style: the year is named in its own sentence', () => {
    const r = reading(STYLED_WORKING.noneWith.answer)
    if (r.kind !== 'working' || r.earlier === null) throw new Error('[test setup]')
    // By hand: that year's count without the style set above the count with it.
    const top: WhatIfReading = { kind: 'offset', track: 'full', reading: { offsetYears: 3, survivalFraction: 0.99, quantizedLowerBound: 0.99, clears: true } }
    const w = headlineWords({ ...r, curve: r.curve.map((y) => (y.offsetYears === 3 ? { ...y, entered: top } : y)) }, { host: SNAPSHOT, planClockYears: 0 }, TODAY)
    expect(w.kind === 'ruled' && w.earlier).toBe('A date needs its year and every later one to read 9 of 10 or better. Stopping in 2029 to 2034 reads 9 of 10 or better with your Guardrails; stopping in 2035 or 2036 doesn’t. Stopping in 2029 without Guardrails reads better than 9 in 10.')
  })
})

describe('a plan opened years after it was built (S12)', () => {
  it('S8 leaves out a stop year that has passed: the next one gives its own price, and with none left no line stands', () => {
    // `dip` on Guardrails, built 2026: 2026 and 2027 clear, 2028 to 2030 miss, the date is 2031. Opened in 2027, that year
    // still counts, at its own figures: 10,807 of 16,000 below the plan (67.5, about 68) and 7,863 cut (49.1, about 49).
    expect(ruled(STYLED_WORKING.sameFewer, SNAPSHOT, 1).earlier).toBe(
      'A date needs its year and every later one to read 9 of 10 or better. Stopping in 2027 reads 9 of 10 or better with your Guardrails; stopping in 2028 to 2030 doesn’t. Stopping in 2027 comes with less spending: about 68 in 100 have a year below your plan; about 49 in 100 take a cut. Without Guardrails it reads 9 of 10.',
    )
    // Opened in 2028 none is left. `later` says nothing then either: its early years did clear, so "take longer" is false.
    for (const key of ['sameFewer', 'later'] as const) for (const host of HOSTS) expect(ruled(STYLED_WORKING[key], host, 2).earlier, key).toBeNull()
  })

  it('this year: the style stays on the date, never on the passing', () => {
    expect(ruled(STYLED_WORKING.sooner, SNAPSHOT, 7).ruledLead).toBe('Your fuck-off date with your Guardrails is around 2033, and by the calendar that’s about now. Without it, around 2035.')
    expect(ruled(STYLED_WORKING.sooner, RINGLESS, 7).ruledLead).toBe('Your fuck-off date with your Guardrails (about 9 of 10 odds) is around 2033, and by the calendar that’s about now. Without it, around 2035.')
  })

  it('a year already past; one year out; and one date both ways', () => {
    expect(ruled(STYLED_WORKING.sooner, SNAPSHOT, 8).ruledLead).toBe('Your fuck-off date with your Guardrails was around 2033, and that year has already come and gone. Without it, around 2035.')
    expect(ruled(STYLED_WORKING.sooner, SNAPSHOT, 6).ruledLead).toBe('Your fuck-off date is about a year out — around 2033, with your Guardrails. Without it, around 2035.')
    expect(ruled(STYLED_WORKING.sameFewer, SNAPSHOT, 6).ruledLead).toBe('Your fuck-off date, with your Guardrails or without it, was around 2031, and that year has already come and gone.')
    expect(ruled(STYLED_WORKING.sameToday, SNAPSHOT, 3).ruledLead, 'a date of today stays today on any clock').toBe('Your fuck-off date is today, by this math, with your Guardrails or without it.')
  })
})

describe('the answer stays as entered', () => {
  const lead = (key: keyof typeof STYLED_ENTERED, host: HeadlineHost, today = TODAY) => {
    const w = headlineWords(reading(STYLED_ENTERED[key].answer), { host, planClockYears: 0 }, today)
    if (w.kind !== 'entered') throw new Error(`${key}: ${w.kind}`)
    return w
  }

  it('all retired, the style unread: today’s count and grade, then that it isn’t worked out; the reason on Snapshot, where it is beside the tabs', () => {
    expect(lead('failed', RINGLESS)).toEqual({
      kind: 'entered',
      lead: 'On the line: 7 of 10 futures your plan covers with spending as entered. Guardrails isn’t worked out.',
      essentials: null,
      why: null,
      spoken: 'On the line: 7 of 10 futures your plan covers with spending as entered. Guardrails isn’t worked out.',
    })
    expect(lead('failed', OTHER_TAB).why).toBe('Why is on the Probability tab.')
    expect(lead('failed', PROBABILITY).why).toBe('Why is under your plan’s ring.')
    expect(lead('failed', { kind: 'tabs', tab: 'probability', planHalf: 'left' }).why).toBe('Why is under the ring that reads your plan.')
    expect(lead('failed', { kind: 'tabs', tab: 'other', planHalf: 'left' }).why).toBe('Why is on the Probability tab.')
    expect(lead('failed', { kind: 'tabs', tab: 'other', planHalf: 'none' }).why).toBe('Your plan’s reading with Guardrails is on Probability, with Your plan on the right.')
    expect(lead('failed', { kind: 'tabs', tab: 'probability', planHalf: 'none' }).why).toBe('Your plan’s reading with Guardrails shows with Your plan picked on the right.')
    expect(lead('failed', SNAPSHOT).why).toBe('Guardrails isn’t worked out in this run.')
    expect(lead('hold', SNAPSHOT).why).toBe('Guardrails isn’t worked out. With no budget, it needs to know how much of your spending can’t be cut, and that isn’t answered yet. Retirement expenses asks it, under Profile → Expenses.')
    expect(lead('noSavings', SNAPSHOT).why).toBe('Guardrails isn’t worked out: this plan has no savings for it to work on.')
    expect(lead('noSavings', PROBABILITY).lead).toBe('Already short: 0 of 10 futures your plan covers with spending as entered. Guardrails isn’t worked out.')
  })

  it('still working, the date unread: the host’s own lead, closed, then that', () => {
    const today = { lead: 'Your fuck-off date is about 9 years out — around 2035' }
    expect(lead('dateFailed', RINGLESS, today)).toMatchObject({ lead: 'Your fuck-off date is about 9 years out — around 2035. Your date with Guardrails isn’t worked out.', why: null })
    expect(lead('dateFailed', SNAPSHOT, { lead: 'No fuck-off date within the next 10 years — with what you’ve entered so far.' }).lead).toBe(
      'No fuck-off date within the next 10 years — with what you’ve entered so far. Your date with Guardrails isn’t worked out.',
    )
    expect(lead('dateFailed', OTHER_TAB, today).why).toBe('Why is on the Probability tab.')
    // Still working, the reason stands in the key-metric column, not under a ring.
    expect(lead('dateFailed', PROBABILITY, today).why).toBe('Why is on this tab.')
  })

  it('only the essentials have a date: no date either way, then their own line, and no price on any host', () => {
    for (const host of HOSTS) {
      expect(lead('essentials', host)).toEqual({
        kind: 'entered',
        lead: 'No fuck-off date within the next 10 years, with your Guardrails or without it.',
        essentials: 'If you cut your spending to the essentials alone for good, stopping around 2033 would have about 9 of 10 odds.',
        why: null,
        spoken: 'No fuck-off date within the next 10 years, with your Guardrails or without it. If you cut your spending to the essentials alone for good, stopping around 2033 would have about 9 of 10 odds.',
      })
    }
  })
})

describe('what stops a host dropping the price', () => {
  it('no style: the host’s own words come back, the very object it handed over', () => {
    const own = { lead: 'On track: 9 of 10 futures your plan covers.', lines: ['a line'] }
    for (const answer of [UNSTYLED.retired, UNSTYLED.working]) {
      for (const compose of [headlineWords, headlineReserve]) {
        const w = compose(reading(answer), { host: PROBABILITY, planClockYears: 0 }, own)
        expect(w.kind === 'today' && w.words === own).toBe(true)
      }
    }
  })

  it('a host written as today’s does not compile, nor does the headline’s reading handed whole to a ring', () => {
    const w = headlineWords(reading(STYLED_RETIRED.higher.answer), { host: RINGLESS, planClockYears: 0 }, TODAY)
    // @ts-expect-error the composed words have no lead to print until a host says which arm it holds
    expect(w.lead).toBeUndefined()
    // @ts-expect-error the ruled arm's lead has its own name, beside its price
    if (w.kind === 'ruled') expect(w.lead).toBeUndefined()
    // @ts-expect-error the headline's reading is not one run's reading
    const face = () => ringFace(reading(STYLED_RETIRED.higher.answer), 'style')
    expect(face).toThrow()
  })
})

describe('the price: one gate, one function', () => {
  const pair = pairOf(STYLED_RETIRED.lower)
  const gained = { ...pair, dateGained: true }

  it('a gained date is owed a price at any count; a lower count is not; and nobody below the plan owes nothing at all', () => {
    expect(priceOwed({ ...pair, dateGained: false })).toBe(false)
    expect(stylePrice({ ...pair, dateGained: false }, pair.draft, 'full')).toBeNull()
    expect(stylePrice(gained, pair.draft, 'full')).toBe('The cost is less spending: about 22 in 100 have a year below your plan; about 20 in 100 take a cut.')
    expect(priceOwed({ ...gained, facts: { ...pair.facts, yearBelowPlanFutures: 0 } })).toBe(false)
  })

  it('S27: the same function under a half, in the full voice, off that half’s own copy', () => {
    const half = pairOf(STYLED_RETIRED.higherFloorCeiling)
    expect(stylePrice({ ...half, dateGained: false }, half.draft, 'full')).toBe(STYLED_RETIRED.higherFloorCeiling.expect.price)
  })

  it('the typed lower limit prints as it was typed, and one year is “one year”', () => {
    const half = pairOf(STYLED_RETIRED.higherFloorCeiling)
    const style = half.draft.spendingStyle
    if (style?.style !== 'floor-and-ceiling') throw new Error('[test setup]')
    const draft = { ...half.draft, spendingStyle: { ...style, lowerShare: 0.125 } }
    expect(stylePrice({ ...half, dateGained: false, facts: { ...half.facts, yearsOnLimitMedian: 1 } }, draft, 'full')).toBe('The cost is less spending: about 85 in 100 are cut, 56 of them to 87.5% of your plan, typically for one year.')
  })

  it('counts at their ends: “more than 99” in full and “over 99” beside the tabs, and a part under 1 in 100 stands whole', () => {
    const half = pairOf(STYLED_RETIRED.higherAllCut)
    const most = { ...half, dateGained: false, facts: { ...half.facts, yearOnLimitFutures: 1_995, yearBelowPlanFutures: 1_999 } }
    expect(stylePrice(most, half.draft, 'full')).toBe('The cost is less spending: typically 61% of your plan when Sam is 90; more than 99 in 100 fall to what can’t be cut, typically for 9 years.')
    expect(stylePrice(most, half.draft, 'row')).toBe('Less spending: typically 61% of plan in 2051; over 99 in 100 fall to what can’t be cut.')
    const fc = pairOf(STYLED_RETIRED.higherFloorCeiling)
    const at = (below: number, limit: number) => stylePrice({ ...fc, dateGained: false, facts: { ...fc.facts, yearBelowPlanFutures: below, yearOnLimitFutures: limit } }, fc.draft, 'full')
    expect(at(1_702, 8)).toBe('The cost is less spending: about 85 in 100 are cut, fewer than 1 in 100 to 85% of your plan, typically for 7 years.')
    expect(at(2_000, 1_125)).toBe('The cost is less spending: every future is cut, about 56 in 100 to 85% of your plan, typically for 7 years.')
    expect(at(300, 0), 'nobody at a limit').toBe('The cost is less spending: about 15 in 100 have a year below your plan.')
  })

  it('“10 of them” only where the first count holds ten: run-outs fill the tenth on `healthss` at a 7% start (16 futures below the plan, 186 run out)', () => {
    const r = pairOf(STYLED_RETIRED.ceiling)
    // As that run reads it: of the 200 at or below, the 14 funded futures have a year below the plan, and none of the 186
    // run-outs.
    const facts = { ...r.facts, yearBelowPlanFutures: 16, runOuts: 186, deepest: { ratio: 0.9741593, year: 20, ruleLiving: 33_121, planLiving: 34_000, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 14, atLimit: 'none', alone: false, limit: undefined } as const }
    expect(stylePrice({ ...r, facts, dateGained: true }, r.draft, 'full')).toBe('The cost is less spending: about 1 in 100 have a year below your plan.')
  })

  it('“10 of them” only where the tenth’s futures with a year below the plan print as the part: `health` at 8% drops it, at 6% keeps it', () => {
    const r = pairOf(STYLED_RETIRED.sameUnderOne)
    const at = (rate: number, facts: SpendingRuleFacts) => {
      const draft = { ...r.draft, spendingStyle: { ...r.draft.spendingStyle!, startingRate: rate } } as typeof r.draft
      return stylePrice({ ...r, facts, dateGained: false }, draft, 'full')
    }
    // Recorded through the app's own calls (buildSpineParams, simulate, summarize). At 8%: 200 at or below 59%, and 95 of
    // them have a year below the plan (105 of the run-outs never went below it), about 5 in 100 against the part's 10.
    const g8 = { ...r.facts, futures: 2_000, yearBelowPlanFutures: 826, yearOnLimitFutures: 62, runOuts: 120, drift: { person: 1, age: 90, year: 31, ratio: 1.0883839, living: 1_141, ranOutBy: 15 } as const, deepest: { ratio: 0.5912335, year: 28, ruleLiving: 32_813, planLiving: 55_500, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 95, atLimit: 'none', alone: true, limit: undefined } as const }
    expect(at(0.08, g8)).toBe('The cost is less spending: about 41 in 100 have a year below your plan.')
    // At 6%: 201 at or below 61%, and 193 of them have a year below the plan, about 10 in 100: the part holds.
    const g6 = { ...r.facts, futures: 2_000, yearBelowPlanFutures: 1_500, yearOnLimitFutures: 97, runOuts: 11, drift: { person: 1, age: 90, year: 31, ratio: 1.0090814, living: 1_141, ranOutBy: 0 } as const, deepest: { ratio: 0.6145918, year: 21, ruleLiving: 34_110, planLiving: 55_500, futuresAtOrBelow: 201, futuresAtOrBelowBelowPlan: 193, atLimit: 'none', alone: true, limit: undefined } as const }
    expect(at(0.06, g6)).toBe('The cost is less spending: about 75 in 100 have a year below your plan, 10 of them at 61% or less.')
  })

  it('a low year a hair under the plan is no level: the count of futures below it stands alone', () => {
    const r = pairOf(STYLED_RETIRED.sameUnderOne)
    // By hand: the 200 at or below are the run's 120 run-outs and 80 funded futures; the funded ones and 15 of the run-outs
    // (its own run's count) have a year below the plan, 95.
    const facts = { ...r.facts, deepest: { ratio: 0.998, year: 20, ruleLiving: 55_389, planLiving: 55_500, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 95, atLimit: 'none', alone: false, limit: undefined } as const }
    expect(stylePrice({ ...r, facts, dateGained: false }, r.draft, 'full')).toBe('The cost is less spending: about 41 in 100 have a year below your plan.')
  })

  it('council P’s like-for-like form: the futures below the plan lead, the ones at the essentials a part of them; with none at the essentials the 1-in-10 low year, then the count alone; never a typical share or a count of cuts; Floor and Ceiling’s form unchanged', () => {
    const r = pairOf(STYLED_RETIRED.higherAllCut)
    const like = (over: Partial<SpendingRuleFacts>) => stylePrice({ ...r, dateGained: true, facts: { ...r.facts, ...over } }, r.draft, 'full', 'plan', 'like-for-like')
    // The nested form, its part "N of them" beside an "about", one as "1 of them falls".
    expect(like({ yearBelowPlanFutures: 1_666, yearOnLimitFutures: 520, yearsOnLimitMedian: 11 })).toBe('The cost is less spending: about 83 in 100 have a year below your plan, 26 of them fall to what can’t be cut, typically for 11 years.')
    expect(like({ yearBelowPlanFutures: 680, yearOnLimitFutures: 22, yearsOnLimitMedian: 6 })).toBe('The cost is less spending: about 34 in 100 have a year below your plan, 1 of them falls to what can’t be cut, typically for 6 years.')
    // Every future below the plan: the part stands whole in its own words.
    expect(like({ yearBelowPlanFutures: 2_000, yearOnLimitFutures: 440, yearsOnLimitMedian: 9 })).toBe('The cost is less spending: every future has a year below your plan, about 22 in 100 fall to what can’t be cut, typically for 9 years.')
    // Under 1 in 100 at the essentials prints no count there: the low year as a part, where it is a level; else the count alone.
    // By hand, the 200 at or below each with a year below the plan: every run-out on this run went below it first.
    const level = { ratio: 0.72, year: 20, ruleLiving: 43_200, planLiving: 60_000, futuresAtOrBelow: 200, futuresAtOrBelowBelowPlan: 200, atLimit: 'none', alone: false, limit: undefined } as const
    expect(like({ yearBelowPlanFutures: 1_666, yearOnLimitFutures: 8, deepest: level })).toBe('The cost is less spending: about 83 in 100 have a year below your plan, 10 of them at 72% or less.')
    expect(like({ yearBelowPlanFutures: 1_666, yearOnLimitFutures: 0, deepest: { ranOut: true, limit: undefined } })).toBe('The cost is less spending: about 83 in 100 have a year below your plan.')
    for (const facts of [r.facts, { ...r.facts, yearOnLimitFutures: 0 }]) expect(['below-limit-part', 'below-low', 'below']).toContain(stylePriceForm(facts, r.draft, 'full', 'like-for-like').form)
    // Floor and Ceiling counts the same way under both picks.
    const fc = pairOf(STYLED_RETIRED.higherFloorCeiling)
    expect(stylePriceForm(fc.facts, fc.draft, 'full', 'like-for-like')).toEqual(stylePriceForm(fc.facts, fc.draft, 'full'))
    // The reserve holds it.
    expect(stylePriceReserve('guardrails', r.draft, 'full').length).toBeGreaterThanOrEqual(like({ yearBelowPlanFutures: 1_999, yearOnLimitFutures: 1_998, yearsOnLimitMedian: 99 })!.length)
  })

  it('an unnamed household: “when you are 90”, and the second person “your spouse”', () => {
    const r = pairOf(STYLED_RETIRED.higher)
    const draft = { ...r.draft, people: [{ ...r.draft.people[0], name: '' }, { ...r.draft.people[1], name: '' }] } as typeof r.draft
    expect(stylePrice({ ...r, dateGained: false }, draft, 'full')).toContain('typically 85% of your plan when you are 90;')
    expect(stylePrice({ ...r, dateGained: false, facts: { ...r.facts, drift: { ...r.facts.drift!, person: 1 } } }, draft, 'full')).toContain('typically 85% of your plan when your spouse is 90;')
  })
})

describe('the top grade (M4)', () => {
  it('on a reading taken with a style reads “Well on track”, on the ring too; the same grade with none reads as today; no other word moves', () => {
    expect([outcomeWord('over-funded', 'style'), outcomeWord('over-funded', 'as-entered')]).toEqual(['Well on track', 'More than covered'])
    for (const s of ['on-track', 'borderline', 'off-track', 'already-failing', 'indeterminate'] as const) expect(outcomeWord(s, 'style'), s).toBe(outcomeWord(s, 'as-entered'))
    const r = pairOf(STYLED_RETIRED.higherToTop)
    expect(ringFace(r.ruled, 'style')).toEqual({ arc: 9, centre: 'better than 9 in 10', caption: 'Well on track' })
    expect(ringFace(r.ruled, 'as-entered').caption).toBe('More than covered')
  })

  it('no ruled sentence on any host says “More than covered”', () => {
    for (const f of [...Object.values(RETIRED), ...Object.values(WORKING)]) for (const host of HOSTS) expect(JSON.stringify(ruled(f, host)), f.name).not.toContain('More than covered')
  })
})

describe('the hidden copy a host holds', () => {
  const textsOf = (w: RuledWords) => [w.ruledLead, w.price, w.edge, w.earlier, w.essentials, w.ring.row, w.ring.price]

  it('takes the same arms as the shown words and never runs shorter; beside the folder tabs it holds no price', () => {
    // Clocks 1 and 4: the earlier years left out as they pass, so another year's price stands in the held copy too.
    for (const [f, planClockYears] of [...Object.values(RETIRED), ...Object.values(WORKING)].flatMap((f) => [0, 1, 4].map((clock) => [f, clock] as const))) {
      for (const host of HOSTS) {
        const shown = ruled(f, host, planClockYears)
        const held = headlineReserve(reading(f.answer), { host, planClockYears }, TODAY)
        if (held.kind !== 'ruled') throw new Error(f.name)
        const inRow = host.kind === 'tabs' && f.answer.kind === 'headline'
        const pairs = textsOf(shown).map((t, i) => [t, textsOf(held)[i]!] as const)
        for (const [i, [own, wide]] of pairs.entries()) {
          if (i === 1 && inRow) expect(wide, f.name).toBeNull()
          else if (own === null) expect(wide, f.name).toBeNull()
          else expect((wide ?? '').length, `${f.name}: “${own}” under “${wide}”`).toBeGreaterThanOrEqual(own.length)
        }
      }
    }
  })

  it('holds a half’s price at its widest before its run lands', () => {
    const { draft } = pairOf(STYLED_RETIRED.higher)
    expect(stylePriceReserve('guardrails', draft, 'full')).toBe(
      'The cost is less spending: more than 99 in 100 have a year below your plan; more than 99 in 100 fall to your essentials, typically for 99 years.',
    )
    // Where the 1-in-10 future never goes below the plan, only the forms that state can print.
    expect(stylePriceReserve('guardrails', draft, 'full', 'plan', 'never-below')).toBe('The cost is less spending: fewer than 1 in 100 have a year below your plan.')
    expect(stylePriceReserve('floor-and-ceiling', draft, 'full', 'plan', 'never-below')).toBe(
      'The cost is less spending: fewer than 1 in 100 are cut, fewer than 1 in 100 to your lower limit or your essentials, typically for 99 years.',
    )
  })
})
