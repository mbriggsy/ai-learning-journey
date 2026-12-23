/**
 * The one amount rule (the walk-9 form council `wf_9f28e691-1dc`, call (1): R4 (b) and walk 9's flip (iii);
 * `docs/plans/features/typed-below-walk9-form-build-spec.md`), as a property: random per-year printed figures over a run
 * of consecutive years go through the core's `typedBelowAmountOf` and the REAL slots — a credit, a shortfall and a close
 * on the typed-below line, and a shortfall on W's stale line — and the words are parsed back by this test's own reading,
 * never the catalog's helpers. Every printed figure must sit beside exactly the years whose figure it is (two groups: each
 * group's figure and years, in year order, never crosswise); one figure must be every year's, or the most of years within the $600 tax drift, said "at most"; a band must name the least
 * and the most and only where three or more groups print. "a year" rides one figure or a band on a run of two or more
 * years, never two groups and never a shortfall. A hand-built wrong amount reds the reading first (insight 152).
 */
import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { slots, type TypedBelowAmount, type TypedBelowSpanFrame } from '@ui/copy'
import { typedBelowAmountOf, type TypedBelowYearFigure } from '../workingYearLeftOver'

/** A run's per-year figures: printed levels far apart, some with a second within the $600 tax
 *  drift, so ties, drifting groups and many groups are all common. */
const runArb = fc
  .tuple(fc.integer({ min: 2026, max: 2030 }), fc.array(fc.constantFrom(1_000, 3_652, 4_212, 4_300, 20_985, 26_985), { minLength: 1, maxLength: 9 }))
  .map(([firstYear, values]) => values.map((dollars, i): TypedBelowYearFigure => ({ calendarYear: firstYear + i, dollars })))

const frame = (years: readonly TypedBelowYearFigure[]): TypedBelowSpanFrame => ({
  answer: 'Your',
  opener: false,
  oneYear: years.length === 1,
  typed: '84,000',
  quote: '105,000',
  source: 'spending',
  bothAlive: false,
  quoteNamed: true,
  typedNamed: true,
  savingsNamed: true,
})

const dollarsOf = (fig: string): number => Number(fig.replace(/,/g, ''))
const fmt = (n: number): string => n.toLocaleString('en-US')
/** "2029" or "2029 through 2031" as the years it names. */
const yearsOf = (words: string): readonly [number, number] => {
  const m = /^(\d{4})(?: through (\d{4}))?$/.exec(words)
  if (m === null) throw new Error(`not years: "${words}"`)
  return [Number(m[1]), Number(m[2] ?? m[1])]
}
/** Groups of consecutive figures no more than $600 apart, this test's own count: a year outside its group's range starts
 *  the next. */
const groupsOf = (years: readonly TypedBelowYearFigure[]): readonly (readonly TypedBelowYearFigure[])[] =>
  years.reduce<TypedBelowYearFigure[][]>((groups, y) => {
    const last = groups.at(-1)
    const all = [...(last ?? []), y].map((x) => x.dollars)
    return last !== undefined && Math.max(...all) - Math.min(...all) <= 600 ? [...groups.slice(0, -1), [...last, y]] : [...groups, [y]]
  }, [])
/** What a group's figure must say of its years: their most, and "at most" exactly where they differ (`saysAtMost`: the
 *  sentence already did, so the amount never says it). */
const groupFault = (years: readonly TypedBelowYearFigure[], said: number, atMost: boolean, saysAtMost: boolean): string | null => {
  const all = years.map((y) => y.dollars)
  if (said !== Math.max(...all)) return `${years[0]!.calendarYear}’s figure is not the one said beside it`
  return atMost === (!saysAtMost && Math.min(...all) !== Math.max(...all)) ? null : '"at most" exactly where the years differ'
}

/** THE READING: an amount's words, with the noun after each figure (`first`, `later`) and whether "a year" may ride, read
 *  back against the run's years — `null` where every figure sits beside exactly its own years, else what broke.
 *  `saysAtMost`: the sentence says "at most" before the amount (every credit). */
const readBack = (words: string, years: readonly TypedBelowYearFigure[], noun: { readonly first: string; readonly later: string }, perYear: boolean, saysAtMost: boolean): string | null => {
  const firstYear = years[0]!.calendarYear
  const lastYear = years.at(-1)!.calendarYear
  const all = years.map((y) => y.dollars)
  const parted = groupsOf(years)
  const groups = parted.length
  const year = perYear && years.length > 1 ? ' a year' : ''
  const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // After "at most" three or more groups say their most alone.
  if (saysAtMost && groups >= 3) return words === `$${fmt(Math.max(...all))}${year}${noun.first}` ? null : 'a band after "at most" that is not the most'
  const one = new RegExp(String.raw`^(at most )?\$([\d,]+)${esc(year)}${esc(noun.first)}$`).exec(words)
  if (one !== null) {
    if (groups !== 1) return `one figure over ${groups} groups`
    return groupFault(years, dollarsOf(one[2]!), one[1] !== undefined, saysAtMost)
  }
  const two = new RegExp(String.raw`^(at most )?\$([\d,]+)${esc(noun.first)} in ([\d a-z]+?) and (at most )?\$([\d,]+)${esc(noun.later)} in ([\d a-z]+)$`).exec(words)
  if (two !== null) {
    if (groups !== 2) return `two groups said over ${groups}`
    const [a0, a1] = yearsOf(two[3]!)
    const [b0, b1] = yearsOf(two[6]!)
    if (a0 !== firstYear || b1 !== lastYear || a1 + 1 !== b0) return 'the two groups’ years do not tile the run in year order'
    if (a1 !== parted[0]!.at(-1)!.calendarYear) return 'the two groups part at another year'
    return groupFault(parted[0]!, dollarsOf(two[2]!), two[1] !== undefined, saysAtMost) ?? groupFault(parted[1]!, dollarsOf(two[5]!), two[4] !== undefined, saysAtMost)
  }
  const band = new RegExp(String.raw`^between \$([\d,]+) and \$([\d,]+)${esc(year)}${esc(noun.first)}$`).exec(words)
  if (band !== null) {
    if (groups < 3) return `a band over ${groups} groups`
    return dollarsOf(band[1]!) === Math.min(...all) && dollarsOf(band[2]!) === Math.max(...all) ? null : 'a band that is not the least and the most'
  }
  return `unread: "${words}"`
}

/** The amount's words out of each real slot, the sentence around them taken off by this test's own reading. */
const between = (s: string, before: string, after: string): string => {
  const at = s.indexOf(before)
  const end = s.indexOf(after, at + before.length)
  if (at === -1 || end === -1) throw new Error(`[test setup] "${before}" … "${after}" not in "${s}"`)
  return s.slice(at + before.length, end)
}
/** A shortfall's amount: in its subject's sentence ("comes up $4,015 short."), or, where two groups or a band print, in the
 *  sentence after it, which says "shortfall" once for its figures, so each reads back here with the noun it stands under. */
const shortfallOf = (s: string): string => {
  const own = ' comes up short. Each year’s shortfall is '
  if (!s.includes(own)) return between(s, ' comes up ', '.')
  const said = between(s, own, '.')
  return said.startsWith('between ') ? `${said} short` : said.replace(/ in /g, ' short in ')
}
const SLOT_READINGS: readonly (readonly [string, (a: TypedBelowAmount, years: readonly TypedBelowYearFigure[]) => string, { readonly first: string; readonly later: string }, boolean, boolean])[] = [
  ['a credit (`workingCostTypedBelowSpanAtQuoteAdds`)', (a, ys) => between(slots.workingCostTypedBelowSpanAtQuoteAdds(frame(ys), a), 'would add at most ', '.'), { first: '', later: '' }, true, true],
  [
    'a shortfall (`workingCostTypedBelowSpanShort`)',
    (a, ys) => shortfallOf(slots.workingCostTypedBelowSpanShort(frame(ys), a)),
    { first: ' short', later: ' short' },
    false,
    false,
  ],
  [
    'a close (`workingCostTypedBelowSpanLess`)',
    (a, ys) => between(slots.workingCostTypedBelowSpanLess(frame(ys), a, false, null), 'that’s ', '. Income tax'),
    { first: ' less in your savings', later: ' less' },
    true,
    false,
  ],
  [
    'W’s stale line (`workingCostStaleShortLaterYears`)',
    (a, ys) => shortfallOf(slots.workingCostStaleShortLaterYears(ys[0]!.calendarYear, ys.at(-1)!.calendarYear, a, '84,000', false)),
    { first: ' short', later: ' short' },
    false,
    false,
  ],
]

describe('the one amount rule — every figure beside its own years, through the real slots (the walk-9 form council’s call (1), flip (iii))', () => {
  it('a property (fast-check, 1,000 runs of one to nine years): each slot’s words read back to the run’s own per-year figures — one figure every year’s, two groups each beside exactly its years in year order, a band the least and the most of three or more groups', () => {
    const seen = { one: 0, two: 0, band: 0 }
    let drifting = 0
    fc.assert(
      fc.property(runArb, (years) => {
        const amount = typedBelowAmountOf(years)
        seen[amount.kind] += 1
        if (amount.kind === 'one' ? amount.drifts : amount.kind === 'two' && amount.groups.some((g) => g.drifts)) drifting += 1
        // A run of one year never takes a band or two groups; the shortfall slot words only runs of two or more years.
        for (const [name, wordsOf, noun, perYear, saysAtMost] of SLOT_READINGS) {
          if (name.startsWith('W’s') && years.length < 2) continue
          const words = wordsOf(amount, years)
          expect(readBack(words, years, noun, perYear, saysAtMost), `${name}: ${JSON.stringify(years.map((y) => [y.calendarYear, y.dollars]))} → "${words}"`).toBeNull()
        }
      }),
      { numRuns: 1_000 },
    )
    expect(seen.one, 'one figure drawn').toBeGreaterThan(0)
    expect(seen.two, 'two groups drawn').toBeGreaterThan(0)
    expect(seen.band, 'bands drawn').toBeGreaterThan(0)
    expect(drifting, 'figures inside the tax drift drawn').toBeGreaterThan(0)
  })

  it('the reading reds on a wrong amount beside the right one (insight 152): two credits $1,363 apart said crosswise, a band over two groups, one figure over two, a band missing the most, a drifting shortfall without its "at most"', () => {
    const stepped = [
      { calendarYear: 2030, dollars: 3_005 },
      { calendarYear: 2031, dollars: 4_368 },
    ]
    const credit = SLOT_READINGS[0]!
    const right = typedBelowAmountOf(stepped)
    expect(right, 'the control’s amount, typed by hand').toEqual({ kind: 'two', groups: [{ figure: '3,005', firstYear: 2030, lastYear: 2030 }, { figure: '4,368', firstYear: 2031, lastYear: 2031 }] })
    expect(credit[1](right, stepped), 'the control’s words, typed by hand').toBe('$3,005 in 2030 and $4,368 in 2031')
    expect(readBack(credit[1](right, stepped), stepped, credit[2], credit[3], credit[4]), 'the control').toBeNull()
    const close = SLOT_READINGS[2]!
    const crosswise: TypedBelowAmount = { kind: 'two', groups: [{ figure: '4,368', firstYear: 2030, lastYear: 2030 }, { figure: '3,005', firstYear: 2031, lastYear: 2031 }] }
    expect(readBack(credit[1](crosswise, stepped), stepped, credit[2], credit[3], credit[4]), 'crosswise').toBe('2030’s figure is not the one said beside it')
    const outOfOrder: TypedBelowAmount = { kind: 'two', groups: [{ figure: '4,368', firstYear: 2031, lastYear: 2031 }, { figure: '3,005', firstYear: 2030, lastYear: 2030 }] }
    expect(readBack(credit[1](outOfOrder, stepped), stepped, credit[2], credit[3], credit[4]), 'out of year order').toBe('the two groups’ years do not tile the run in year order')
    expect(readBack(close[1]({ kind: 'band', least: '3,005', most: '4,368' }, stepped), stepped, close[2], close[3], close[4]), 'walk 8’s range over two groups').toBe('a band over 2 groups')
    expect(readBack(credit[1]({ kind: 'one', figure: '4,368' }, stepped), stepped, credit[2], credit[3], credit[4]), 'one figure over two').toBe('one figure over 2 groups')
    const drift = [20_985, 20_644, 20_312, 19_988, 19_672, 19_723, 19_422].map((dollars, i) => ({ calendarYear: 2026 + i, dollars }))
    expect(close[1](typedBelowAmountOf(drift), drift), 'the drift witness’s band on a close, typed by hand').toBe('between $19,422 and $20,985 a year less in your savings')
    expect(credit[1](typedBelowAmountOf(drift), drift), '…and after a credit’s "at most", the most alone').toBe('$20,985 a year')
    expect(readBack(close[1]({ kind: 'band', least: fmt(19_422), most: fmt(20_644) }, drift), drift, close[2], close[3], close[4]), 'a band missing the most').toBe('a band that is not the least and the most')
    // W's stale line, B's run: seven shortfalls within the tax drift, so their most, once, "at most".
    const b = [4_015, 4_065, 4_114, 4_163, 4_212, 3_903, 3_953].map((dollars, i) => ({ calendarYear: 2026 + i, dollars }))
    const [, staleWords, noun, perYear, saysAtMost] = SLOT_READINGS[3]!
    expect(typedBelowAmountOf(b)).toEqual({ kind: 'one', figure: '4,212', drifts: true })
    expect(staleWords(typedBelowAmountOf(b), b), 'B’s run, typed by hand').toBe('at most $4,212 short')
    expect(readBack('at most $4,212 short', b, noun, perYear, saysAtMost), 'the control').toBeNull()
    expect(readBack('$4,212 short', b, noun, perYear, saysAtMost), 'the most said as every year’s').toBe('"at most" exactly where the years differ')
    expect(readBack('at most $4,163 short', b, noun, perYear, saysAtMost), '"at most" under a year’s own shortfall').toBe('2026’s figure is not the one said beside it')
  })
})
