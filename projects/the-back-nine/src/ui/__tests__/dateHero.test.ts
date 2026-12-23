// The date hero's two claim lines, moved out of `reentry.test.tsx` with their functions by Act 6's RC0, unchanged.
import { describe, expect, it } from 'vitest'
import type { DateTrackOutcome } from '@shared/model'
import { copy, slots } from '../copy'
import { floorOddsText } from '../dateOdds'
import type { DateSplitView } from '../dateSplit'
import { floorLineText, heroLead } from '../dateHero'

describe('heroLead — the U13 wall-time anchor (the date answer must not decay silently)', () => {
  const dated: DateTrackOutcome = {
    kind: 'date',
    offsetYears: 7,
    grade: { quantizedLowerBound: 0.9 },
    unconfirmed: false,
  } as unknown as DateTrackOutcome

  it('un-anchored (the preview harness): the legacy relative framing, unchanged', () => {
    expect(heroLead(dated, 30)).toBe(slots.dateInYears(7))
  })

  it('anchored at elapsed 0 (every fresh session): the relative count is UNCHANGED and the calendar label rides along', () => {
    expect(heroLead(dated, 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 0 })).toBe(
      'Your date is about 7 years out, around 2033',
    )
  })

  it('anchored on an AGED plan: the count re-derives from TODAY while the calendar label holds (never a replayed build-day count)', () => {
    expect(heroLead(dated, 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 3 })).toBe(
      slots.dateInYearsAnchored(4, 2033),
    )
  })

  it('the arrived arms are STRICT (U17 §S2.5 rewrote this pin): AT the clock speaks "about now"; PAST it says the year has passed', () => {
    // The predecessor expected dateInYearsPast for BOTH — the non-strict collapse §S2.5 killed:
    // a date exactly this year and a date two years gone are different facts, and only the first
    // may read "about now" (agreeing with the ladder's "stopping today" crown at the boundary).
    expect(heroLead(dated, 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 7 })).toBe(
      'Your plan put your date around 2033. That is about now.',
    )
    expect(heroLead(dated, 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 9 })).toBe(
      'Your plan put your date around 2033. That year has passed.',
    )
  })

  it('offset 0 stays the free-today claim regardless of anchor (the engine crowned NOW — no arithmetic to do)', () => {
    const now = { ...dated, offsetYears: 0 } as DateTrackOutcome
    expect(heroLead(now, 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 2 })).toBe(copy.dateFreeToday)
  })
})

describe('floorLineText — the SAME anchor as the hero (ultramode 2026-07-09: one screen, one time base)', () => {
  // The floor and hero share a screen; an anchored hero beside an un-anchored floor could
  // even invert the true floor<lifestyle ordering on an aged vault.
  const split = (floorOffset: number): Extract<DateSplitView, { kind: 'split' }> =>
    ({
      kind: 'split',
      lifestyle: { kind: 'confirmed-date', offsetYears: 7 } as unknown as DateSplitView & object,
      floor: { kind: 'covered', offsetYears: floorOffset, quantizedLowerBound: 0.8, unconfirmed: false },
      inverted: false,
    }) as unknown as Extract<DateSplitView, { kind: 'split' }>
  // The same conservative register the render composes — the render's own producer,
  // never a re-typed odds string.
  const odds = () => floorOddsText(0.8)

  // Council E's Q2 (U11): the condition first, so the year never reads as a second stop date in the hero's grammar; no
  // dollar, no style's name, "would have" keeping it hypothetical; the arrived arms the plan's own year.
  const IF = 'If you cut your spending to the essentials alone for good,'

  it('un-anchored (the preview harness): years from the plan’s start, "a year" for one', () => {
    expect(floorLineText(split(5), 30)).toBe(`${IF} stopping in about 5 years would have about 8 of 10 odds.`)
    expect(floorLineText(split(1), 30)).toBe(`${IF} stopping in about a year would have about 8 of 10 odds.`)
    expect(floorLineText(split(5), 30)).toBe(slots.dateFloorCovered(5, odds(), false))
  })

  it('anchored at elapsed 0 (every fresh session): the calendar year, no count', () => {
    expect(floorLineText(split(5), 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 0 })).toBe(`${IF} stopping around 2031 would have about 8 of 10 odds.`)
  })

  it('anchored on an AGED vault: the same calendar year, so nothing re-derives', () => {
    expect(floorLineText(split(5), 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 3 })).toBe(`${IF} stopping around 2031 would have about 8 of 10 odds.`)
  })

  it('the arrived arms are STRICT (U17 §S2.5 rewrote this pin): AT the clock "about now"; PAST it the year has passed', () => {
    // Mirrors heroLead's rewritten pin — one idiom per screen, each line naming its own date.
    expect(floorLineText(split(5), 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 5 })).toBe(
      `${IF} your plan gave stopping around 2031 about 8 of 10 odds. That is about now.`,
    )
    expect(floorLineText(split(5), 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 8 })).toBe(
      `${IF} your plan gave stopping around 2031 about 8 of 10 odds. That year has passed.`,
    )
  })

  it('offset 0 keeps "stopping today" under any anchor (the essentials clear from the plan start and every later year)', () => {
    expect(floorLineText(split(0), 30, { startCalendarYear: 2026, yearsSincePlanBuilt: 4 })).toBe(`${IF} stopping today would have about 8 of 10 odds.`)
  })

  // The hedge where the year is the last one B9 tries (council E2): its own sentence after the three arms still ahead or "today"; inside the arrival
  // sentence on the two arrived arms ("That year, never confirmed, …"), so those hold one line on the Analysis lead; and
  // neither where the floor's year is confirmed.
  const HEDGE = ' B9 tries no later year to confirm it.'
  const floorAt = (unconfirmed: boolean) => (offsetYears: number, yearsSincePlanBuilt?: number) =>
    floorLineText(
      { ...split(offsetYears), floor: { kind: 'covered', offsetYears, quantizedLowerBound: 0.8, unconfirmed } } as unknown as Extract<DateSplitView, { kind: 'split' }>,
      30,
      yearsSincePlanBuilt === undefined ? undefined : { startCalendarYear: 2026, yearsSincePlanBuilt },
    )

  it('the last-year hedge: its own sentence after the three arms not yet arrived (no clock, today, a year ahead)', () => {
    const edge = floorAt(true)
    expect(edge(5)).toBe(`${IF} stopping in about 5 years would have about 8 of 10 odds.${HEDGE}`)
    expect(edge(0, 4)).toBe(`${IF} stopping today would have about 8 of 10 odds.${HEDGE}`)
    expect(edge(5, 0)).toBe(`${IF} stopping around 2031 would have about 8 of 10 odds.${HEDGE}`)
    expect(edge(5, 3)).toBe(`${IF} stopping around 2031 would have about 8 of 10 odds.${HEDGE}`)
  })

  it('the last-year hedge on the two arrived arms: inside the arrival sentence, "never confirmed", and no edge sentence after it', () => {
    const edge = floorAt(true)
    expect(edge(5, 5)).toBe(`${IF} your plan gave stopping around 2031 about 8 of 10 odds. That year, never confirmed, is about now.`)
    expect(edge(5, 8)).toBe(`${IF} your plan gave stopping around 2031 about 8 of 10 odds. That year, never confirmed, has passed.`)
    for (const line of [edge(5, 5), edge(5, 8)]) expect(line).not.toContain(HEDGE.trim())
  })

  it('a confirmed floor year carries neither the edge sentence nor "never confirmed", on any arm', () => {
    const plain = floorAt(false)
    for (const line of [plain(5), plain(0, 4), plain(5, 0), plain(5, 3), plain(5, 5), plain(5, 8)]) {
      expect(line).not.toContain(HEDGE.trim())
      expect(line).not.toContain('never confirmed')
    }
  })

  it('the no-date arms name the last year B9 tries, counted from the year the plan starts: the same year however late the plan is opened', () => {
    const noFloor = {
      ...split(5),
      floor: { kind: 'not-within-window' },
    } as unknown as Extract<DateSplitView, { kind: 'split' }>
    const neither = { ...noFloor, lifestyle: { kind: 'no-date-in-window' } } as unknown as Extract<DateSplitView, { kind: 'split' }>
    const none = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] } as unknown as DateTrackOutcome
    for (const yearsSincePlanBuilt of [0, 1, 3, 11]) {
      const anchor = { startCalendarYear: 2026, yearsSincePlanBuilt }
      expect(heroLead(none, 10, anchor)).toBe('B9 found no date through 2036, with what you’ve entered so far.')
      expect(heroLead(none, 10, anchor, true)).toBe('B9 found no date through 2036.')
      expect(floorLineText(noFloor, 10, anchor)).toBe('B9 found no date for the essentials alone through 2036, with what you’ve entered so far.')
      expect(floorLineText(noFloor, 10, anchor, true)).toBe('B9 found no date for the essentials alone through 2036.')
      expect(floorLineText(neither, 10, anchor)).toBe('B9 found no date for the essentials alone through 2036 either.')
    }
    expect(heroLead(none, 10, { startCalendarYear: 2027, yearsSincePlanBuilt: 0 }), 'the year moves with the plan’s start').toBe('B9 found no date through 2037, with what you’ve entered so far.')
    expect(heroLead(none, 10), 'no plan clock: no year to name').toBe('B9 found no date in the years it tries, with what you’ve entered so far.')
  })
})
