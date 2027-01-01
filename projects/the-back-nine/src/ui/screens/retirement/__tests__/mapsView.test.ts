import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { ROUGH_WINDOW_YEARS } from '@engine/reference/roughSequence'
import type { LedgerAfterRunOut, LedgerYearRow } from '@shared/model'
import type { ModelAnswer } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { DEDUCTING_RETIRED, DEDUCTING_WORKING } from '../../../__tests__/deductingPlans'
import { copy, slots } from '../../../copy'
import { tableRunFor, type TableMeta, type TableView } from '../../../workbench/tableRun'
import { formatTableDollars, payCheckNotes } from '../../../workbench/yearTableChrome'
import { cashFlowsView, leavesOf, type CashFlowsInput, type SummaryDrill } from '../cashFlowsView'
import { MAP_GAP_MIN, mapsView, type MapNode, type MapsInput, type MapsView } from '../mapsView'

/**
 * Retirement → Cash Flows → Maps' composer (plan 6, RC20). ONE SOURCE OF TRUTH: every leaf of a year's map is the very
 * cell the Summary (or its drill) prints for the same run, year and future; a group and a total are sums of the printed
 * leaves beside them. THE BALANCE: over every dev seed's rows in both futures, money in equals money out as the row's
 * own fields give them (the employer's deposits and the moves inside savings off the map), so no year draws the gap; a
 * year that does not balance draws the gap as its own named node, never absorbed. A ran-out year and a working year
 * with no W get words, never a map; the scrubber's years and ages are the rows'.
 */

type Run = { readonly name: string; readonly meta: TableMeta; readonly view: TableView; readonly rows: readonly LedgerYearRow[]; readonly after?: LedgerAfterRunOut | null }

/** Every dev seed, and the two plans with the whole Tax deductions card filled. */
const PLANS = { ...DEV_SEEDS, deductingRetired: DEDUCTING_RETIRED, deductingWorking: DEDUCTING_WORKING }

/** Every plan's table runs in both futures, from the same request the page makes (`tableRunFor`; a working seed at a
 *  band four years out, its lifestyle track). */
function seedRuns(names?: readonly string[], track: 'lifestyle' | 'floor' = 'lifestyle'): Run[] {
  const out: Run[] = []
  for (const [name, draft] of Object.entries(PLANS)) {
    if (names !== undefined && !names.includes(name)) continue
    let run = tableRunFor({ kind: 'headline', tier: 'final', draft, inputKey: 'k' } as unknown as ModelAnswer)
    if (run.kind === 'withheld' && run.reason === 'no-date-answer') {
      run = tableRunFor({
        kind: 'date',
        tier: 'final',
        draft,
        outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1, band: { offsetYears: 4, track } },
        inputKey: 'k',
      } as unknown as ModelAnswer)
    }
    if (run.kind !== 'run') continue
    for (const view of ['steady', 'rough'] as const) {
      const ask = run.views[view]
      if (ask.kind !== 'run') continue
      const res = simulate(ask.request.params, ask.request.seed, ask.request.options)
      const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
      if (rows.length > 0) out.push({ name, meta: run.meta, view, rows, after: (res.indeterminate || res.infeasible ? undefined : res.distribution.ledgerAfterRunOut) ?? null })
    }
  }
  return out
}

const at = (run: Pick<Run, 'meta' | 'view' | 'rows'>, t: number | null, over: Partial<MapsInput> = {}): MapsView =>
  mapsView({ rows: run.rows, meta: run.meta, future: run.view, t, choice: 'flow', runName: copy.workbenchRailPlanLabel, historyEndYear: 1995, readOnly: false, ...over })

const mapOf = (v: MapsView) => {
  if (v.body.kind !== 'map') throw new Error(`no map: ${JSON.stringify(v.body)}`)
  return v.body
}

const dollarsOf = (text: string): number => Number(text.replace(/[^0-9]/g, ''))
/** A sum's words, worked out here on their own: "~" when any part carries one, the dollars grouped. */
const sumText = (parts: readonly { text: string; dollars: number }[]): string =>
  `${parts.some((p) => p.text.startsWith('~')) ? '~' : ''}$${parts.reduce((s, p) => s + p.dollars, 0).toLocaleString('en-US')}`

/** Cash Flows on Maps for one run, as the page asks for it. */
const mapsInput = (run: Run, over: Partial<CashFlowsInput> = {}): CashFlowsInput => ({
  tab: 'maps',
  drill: null,
  maps: { t: null, choice: 'flow' },
  readOnly: false,
  accounts: 'end',
  future: run.view,
  pick: 'plan',
  offers: { working: null, kept: [], recommended: false, paired: null },
  plan: { kind: 'ready', rows: run.rows, after: run.after ?? null, meta: run.meta, updating: false, answerKey: 'k' },
  roughYears: { start: 1966, end: 1995, years: ROUGH_WINDOW_YEARS, dropStart: 1973 },
  wallCalendarYear: run.meta.startCalendarYear + 1,
  stateClause: null,
  planPrice: null,
  ...over,
})

describe('mapsView — the balance over every dev seed, both futures', () => {
  const runs = seedRuns()

  it('[test setup] reaches working and retired households, maps and ran-out years', () => {
    expect(runs.length).toBeGreaterThan(40)
    expect(runs.some((r) => r.rows.some((x) => x.workingYear !== undefined))).toBe(true)
    expect(runs.some((r) => r.rows.some((x) => x.ranOut))).toBe(true)
  })

  it('the Summary’s two totals differ by the income not kept, in every funded year of every seed, and every part of them is on the Summary', () => {
    let funded = 0
    for (const run of runs) {
      const v = cashFlowsView(mapsInput(run, { tab: 'summary' }))
      if (v.body.kind !== 'table') throw new Error(run.name)
      const ids = leavesOf(v.body.columns).map((l) => l.id)
      const [moneyIn, moneyOut] = [/^(pay|other)-\d$|^social-security$|^draw-|^hsa-spend$|^ira-gift$|^other-inflows$/, /^(spending|aca-net|medicare|medicare-extras|income-tax|tax-on-pay|payroll|kept-in-taxable|one-time-kept)$|^put-in-|^inherited-\d-moved$/]
      run.rows.forEach((r, k) => {
        const row = v.body.kind === 'table' ? v.body.rows[k]! : null
        const cell = (id: string) => row!.cells[id]?.value ?? 0
        if (r.ranOut) return
        funded++
        const who = `${run.name} ${run.view} t=${r.t}`
        expect(cell('not-kept'), who).toBe(r.incomeNotKept)
        expect(Math.abs(cell('total-in') - cell('total-out') - r.incomeNotKept), who).toBeLessThan(2)
        const shown = (re: RegExp) => ids.filter((id) => re.test(id)).reduce((s, id) => s + cell(id), 0)
        // Each part prints to the dollar and a part under $1 has no column, so the sums sit within a dollar a part.
        expect(Math.abs(shown(moneyIn) - cell('total-in')), `${who}: money in`).toBeLessThan(5)
        expect(Math.abs(shown(moneyOut) - cell('employer-part') - cell('total-out')), `${who}: money out`).toBeLessThan(5)
      })
    }
    expect(funded).toBeGreaterThan(2_000)
  })

  it('from the run-out on, a year that falls short pays out all it had, and every year’s money in is what it paid and what was left', () => {
    let short = 0
    let later = 0
    for (const run of runs.filter((r) => r.after != null && 'years' in r.after)) {
      const v = cashFlowsView(mapsInput(run, { tab: 'summary' }))
      if (v.body.kind !== 'table') throw new Error(run.name)
      const k0 = run.rows.length - 1
      v.body.rows.slice(k0).forEach((row, k) => {
        const who = `${run.name} ${run.view} year ${row.cells['year']!.text}`
        const cell = (id: string) => row.cells[id]?.value ?? null
        if (cell('total-out') === null) return
        if (k > 0) later++
        if ((cell('shortage') ?? 0) > 0.005) {
          short++
          expect(row.cells['not-kept'], `${who}: the column is there`).toBeDefined()
          expect(cell('not-kept'), who).toBeNull()
          // The two sides from two paths: what came in, and the engine's paid spending with the bills it could pay.
          expect(Math.abs(cell('total-in')! - cell('total-out')!), who).toBeLessThan(0.01)
        } else expect(Math.abs(cell('total-in')! - cell('total-out')! - cell('not-kept')!), who).toBeLessThan(0.01)
        // The parts as shown come to more than the total by the bills the year could not pay, and by nothing else.
        const engine = run.after != null && 'years' in run.after ? run.after.years[k]! : undefined
        if (engine === undefined || engine.kind === 'working') throw new Error(`${who}: a total with no priced year behind it`)
        const parts = ['spending', 'income-tax', 'aca-net', 'medicare', 'medicare-extras'].reduce((s, id) => s + (cell(id) ?? 0), 0)
        // No seed leaves a bill unpaid (cashFlowsView.test.ts has a year that does, by hand). A part under $1 has no column.
        expect(Math.abs(parts - cell('total-out')! - engine.unpaidBills), who).toBeLessThan(3)
        expect(row.cells['spending']!.text, `${who}: a year that paid nothing prints 0`).not.toBe('')
      })
    }
    expect([short > 20, later > 50], `[test setup] ${short} short, ${later} later`).toEqual([true, true])
  })

  it('every year with a map balances: no gap, and the two printed totals differ only by the leaves’ rounding', () => {
    let maps = 0
    for (const run of runs) {
      for (const r of run.rows) {
        const v = at(run, r.t)
        if (v.body.kind !== 'map') continue
        maps++
        const leaves = v.body.nodes.filter((n) => n.value !== null)
        expect(v.body.gap, `${run.name} ${run.view} t=${r.t}`).toBe(false)
        expect(Math.abs(dollarsOf(v.body.totalIn) - dollarsOf(v.body.totalOut)), `${run.name} ${run.view} t=${r.t}`).toBeLessThanOrEqual(leaves.length)
        // A sum is the sum of the printed parts beside it.
        const total = v.body.nodes.find((n) => n.id === 'total-in')!
        expect(total.dollars).toBe(v.body.nodes.filter((n) => n.column === 0).reduce((s, n) => s + n.dollars, 0))
        for (const g of v.body.nodes.filter((n) => n.column === 2 && n.value === null && n.group !== 'gap')) {
          expect(g.dollars, `${run.name} ${g.id}`).toBe(v.body.nodes.filter((n) => n.column === 3 && n.group === g.group).reduce((s, n) => s + n.dollars, 0))
        }
        const who = `${run.name} ${run.view} t=${r.t}`
        const m = v.body
        const byId = new Map(m.nodes.map((n) => [n.id, n]))
        // F1: a flow speaks the figure it carries (its source into Total inflows, else the node it feeds), and that
        // node's dollars are the flow's width.
        for (const l of m.links) {
          const from = byId.get(l.from)!
          const to = byId.get(l.to)!
          const carried = l.to === 'total-in' ? from : to
          expect(l.spoken, `${who} ${l.from}→${l.to}`).toBe(slots.mapsLinkWords(from.name, to.name, carried.text))
          expect(carried.dollars, `${who} ${l.from}→${l.to}: the width is the carried figure`).toBe(l.weight)
        }
        // F3: the sums' words. Each sum (the total, a group) prints the sum of its parts' printed dollars, with "~"
        // exactly when one of its parts carries one.
        const leavesOf = (g: string) => m.nodes.filter((n) => n.group === g && n.value !== null)
        expect(total.text, `${who}: Total inflows' words`).toBe(sumText(m.nodes.filter((n) => n.column === 0)))
        for (const g of m.nodes.filter((n) => n.column === 2 && n.value === null && n.group !== 'gap')) expect(g.text, `${who} ${g.id}`).toBe(sumText(leavesOf(g.group)))
        // The tiles, the phone's only view: each tile's words are its parts' sum (or its one node's), its parts listed
        // as the nodes print them, and the tiles add up to each side's total.
        for (const t of [...m.inTiles, ...m.outTiles]) {
          const parts = t.group === 'gap' ? m.nodes.filter((n) => n.group === 'gap') : leavesOf(t.group)
          expect(t.text, `${who} tile ${t.id}`).toBe(parts.length === 1 ? parts[0]!.text : sumText(parts))
          if (t.leaves.length > 0) expect(t.leaves.map((x) => [x.id, x.text]), `${who} tile ${t.id}'s parts`).toEqual(parts.map((n) => [n.id, n.text]))
        }
        expect(m.inTiles.reduce((s, t) => s + dollarsOf(t.text), 0), `${who}: the in tiles add to Total inflows`).toBe(dollarsOf(m.totalIn))
        expect(m.outTiles.reduce((s, t) => s + dollarsOf(t.text), 0), `${who}: the out tiles add to Total outflows`).toBe(dollarsOf(m.totalOut))
        expect(m.totalIn).toBe(total.text)
        expect(m.totalOut, `${who}: Total outflows' words`).toBe(sumText(m.nodes.filter((n) => n.value !== null && (n.column === 3 || (n.column === 2 && n.group !== 'total')))))
        expect(m.totalInWords).toBe(slots.mapsTotalWords(copy.mapsTotalIn, m.totalIn))
        expect(m.totalOutWords).toBe(slots.mapsTotalWords(copy.mapsTotalOut, m.totalOut))
        // A year that balances is called rounding only where the printed sides differ.
        expect(v.notes.includes(copy.mapsRoundingNote), `${who}: the rounding note`).toBe(dollarsOf(m.totalIn) !== dollarsOf(m.totalOut))
        // A plan with no one-time money (gap 5's U5) draws no part of it, and says nothing of it.
        if (run.meta.oneTime === undefined) {
          expect(m.nodes.some((n) => n.group === 'other-inflows' || n.id === 'one-time-kept'), `${who}: no one-time money`).toBe(false)
          expect(v.notes, `${who}: no one-time note`).not.toContain(copy.mapsOneTimeKept)
        }
      }
    }
    expect(maps, '[test setup] maps drawn').toBeGreaterThan(1000)
  })

  it('every year’s own sentences, never collapsed: a first death names the one on their own, a not-kept year says so on every year of its run, the rough view’s first steady year says so', () => {
    let deaths = 0
    let notKept = 0
    let steadyFrom = 0
    for (const run of runs) {
      run.rows.forEach((r, k) => {
        const v = at(run, r.t)
        const year = run.meta.startCalendarYear + r.t
        expect(v.yearNotes.some((n) => n.includes('The same each year through')), `${run.name} ${year}: never collapsed`).toBe(false)
        const prev = run.rows[k - 1]
        if (run.meta.people.length === 2 && r.alive.filter(Boolean).length === 1 && (prev === undefined ? 2 : prev.alive.filter(Boolean).length) === 2) {
          const s = run.meta.people[r.alive.indexOf(true)]!
          expect(v.yearNotes, `${run.name} ${year}: the first death`).toContain(slots.cashFlowsYearNote(year, slots.workbenchRowSurvivor(s.mid, s.you)))
          deaths++
        }
        if (formatTableDollars(r.incomeNotKept) !== '0') {
          const amount = formatTableDollars(r.incomeNotKept)
          if (r.workingYear === undefined) expect(v.yearNotes, `${run.name} ${year}: not kept`).toContain(slots.cashFlowsYearNote(year, slots.workbenchRowNotKeptRetired(amount)))
          else expect(v.yearNotes.some((n) => n.startsWith(`${year}: `) && n.includes(`About $${amount} `)), `${run.name} ${year}: the left over not kept`).toBe(true)
          notKept++
        }
        if (run.view === 'rough' && r.t === ROUGH_WINDOW_YEARS) {
          expect(v.yearNotes[0], `${run.name}: the rough view's steady-from line`).toBe(slots.cashFlowsYearNote(year, slots.workbenchRoughSteadyFrom(1995)))
          steadyFrom++
        }
      })
    }
    expect([deaths, notKept, steadyFrom].every((n) => n > 0), `[test setup] deaths ${deaths}, not-kept years ${notKept}, steady-from ${steadyFrom}`).toBe(true)
  })

  it('no word on Maps names a table, a row or a column (the Summary’s own words stay the Summary’s)', () => {
    const tableWords = /\b(table|rows?|columns?)\b/i
    for (const run of runs) {
      const v = cashFlowsView(mapsInput(run))
      if (v.body.kind !== 'maps') throw new Error('no maps')
      for (const line of [...v.lines, ...v.stopgaps, ...v.footnotes, ...v.sourceKey.map((e) => e.accounts)]) expect(line, `${run.name} ${run.view}`).not.toMatch(tableWords)
      for (const r of run.rows) {
        const y = at(run, r.t)
        const words = [...y.notes, ...y.yearNotes, y.heading, y.phoneNote, y.body.kind === 'words' ? y.body.words : '']
        for (const w of words) expect(w, `${run.name} ${run.view} t=${r.t}`).not.toMatch(tableWords)
      }
    }
  })

  it('a ran-out year gets words, never a map, and every other year of that run says when the money runs out', () => {
    const run = runs.find((r) => r.rows.some((x) => x.ranOut))!
    const last = run.rows.at(-1)!
    expect(last.ranOut).toBe(true)
    const year = run.meta.startCalendarYear + last.t
    const v = at(run, last.t)
    expect(v.body).toEqual({ kind: 'words', tone: 'status', words: slots.mapsRanOut(year) })
    expect(at(run, run.rows[0]!.t).runsOut).toBe(slots.mapsRunsOut(year))
    expect(v.scrubber.endMark).toBe(copy.cashFlowsShortYear)
  })
})

describe('mapsView — one source of truth: every leaf is the Summary’s own cell for the same run, year and future', () => {
  const DRILLS: readonly (SummaryDrill | null)[] = [null, 'income', 'distribution', 'other', 'expenses', 'saving']
  // Lifestyle runs and a floor-band run (its spending after work the essentials, `meta.track === 'floor'`),
  // `surpluswidest` (its other income: leaf `other-0`) and `dateinherit` (an inheritance: leaves `other-inflows-0` and
  // `one-time-kept`, gap 5's U5).
  for (const run of [...seedRuns(['retired', 'dip', 'tablewidest', 'surpluswidest', 'dateinherit', 'deductingRetired']), ...seedRuns(['dip'], 'floor').map((r) => ({ ...r, name: `${r.name} floor` }))]) {
    it(`${run.name} ${run.view}: each leaf's id, field and printed words match the Summary's cell in every year`, () => {
      const input = (drill: SummaryDrill | null): CashFlowsInput => ({
        tab: 'summary',
        drill,
        maps: { t: null, choice: 'flow' },
        readOnly: false,
        accounts: 'end',
        future: run.view,
        pick: 'plan',
        offers: { working: null, kept: [], recommended: false, paired: null },
        plan: { kind: 'ready', rows: run.rows, after: null, meta: run.meta, updating: false, answerKey: 'k' },
        roughYears: { start: 1966, end: 1995, years: ROUGH_WINDOW_YEARS, dropStart: 1973 },
        wallCalendarYear: run.meta.startCalendarYear,
        stateClause: null,
        planPrice: null,
      })
      // Every cell the Summary and its drills print, by column id and row.
      const cells = new Map<string, { text: string; value: number | null }>()
      for (const d of DRILLS) {
        const v = cashFlowsView(input(d))
        if (v.body.kind !== 'table') throw new Error('no table')
        v.body.rows.forEach((row) => {
          for (const [id, c] of Object.entries(row.cells)) cells.set(`${row.key}|${id}`, c)
        })
      }
      let checked = 0
      const ids = new Set<string>()
      for (const r of run.rows) {
        const v = at(run, r.t)
        if (v.body.kind !== 'map') continue
        const leaves: { id: string; text: string; value: number }[] = [
          ...v.body.nodes.filter((n): n is MapNode & { value: number } => n.value !== null),
          ...[...v.body.inTiles, ...v.body.outTiles].flatMap((t) => t.leaves),
        ]
        for (const leaf of leaves) {
          const cell = cells.get(`${r.t}|${leaf.id}`)
          expect(cell, `${run.name} t=${r.t} ${leaf.id}: a column the Summary prints`).toBeDefined()
          expect(leaf.value, `${run.name} t=${r.t} ${leaf.id}: the same field`).toBe(cell!.value)
          // The Summary's cell drops the "$" (table law); the map prints it after the mark.
          expect(leaf.text.replace('$', ''), `${run.name} t=${r.t} ${leaf.id}: the same printed figure`).toBe(cell!.text)
          ids.add(leaf.id)
          checked++
        }
      }
      expect(checked, '[test setup] leaves checked').toBeGreaterThan(20)
      if (run.name === 'deductingRetired') expect(ids.has('ira-gift'), '[test setup] it gives from an IRA').toBe(true)
      if (run.name === 'surpluswidest') expect(ids.has('other-0'), '[test setup] surpluswidest reaches other income').toBe(true)
      if (run.name === 'dateinherit') expect(['other-inflows-0', 'one-time-kept'].every((id) => ids.has(id)), '[test setup] dateinherit reaches its inheritance').toBe(true)
    })
  }

  it('[test setup] the floor band reaches a floor-track run', () => {
    expect(seedRuns(['dip'], 'floor').some((r) => r.meta.track === 'floor')).toBe(true)
  })
})

describe('mapsView — the parts of a year', () => {
  const [retired] = seedRuns(['retired'])
  const dip = seedRuns(['dip'])[0]!

  it('the slider speaks each person by name with their age, one on their own after a death, never a dash', () => {
    const run = seedRuns().find((x) => x.meta.people.length === 2 && x.rows.some((r) => r.alive.filter(Boolean).length === 1))!
    const v = at(run, null)
    run.rows.forEach((r, k) => {
      const spoken = v.scrubber.years[k]!.spoken
      expect(spoken.startsWith(`${run.meta.startCalendarYear + r.t}: `)).toBe(true)
      expect(spoken).not.toContain('–')
      run.meta.people.forEach((p, i) => {
        if (r.alive[i] === true) expect(spoken, `${run.name} t=${r.t}`).toContain(`${p.mid} ${p.you ? 'are' : 'is'} ${p.currentAge + r.t}`)
        else expect(spoken, `${run.name} t=${r.t}`).not.toContain(`${p.mid} `)
      })
      if (r.alive.filter(Boolean).length === 1) expect(spoken).toMatch(/, on (your|their) own/)
    })
    // The readout still prints both ages, a dash for the one gone.
    const gone = run.rows.findIndex((r) => r.alive.filter(Boolean).length === 1)
    expect(v.scrubber.years[gone]!.text).toContain('–')
  })

  it('the scrubber’s years and both ages are the rows’, the first year chosen by default, an asked year clamped', () => {
    const v = at(retired!, null)
    expect(v.scrubber.years).toHaveLength(retired!.rows.length)
    expect(v.scrubber.index).toBe(0)
    const r5 = retired!.rows[5]!
    const y5 = at(retired!, r5.t).scrubber.years[5]!
    expect(y5.year).toBe(retired!.meta.startCalendarYear + r5.t)
    expect(y5.ages).toBe(retired!.meta.people.map((p, i) => (r5.alive[i] ? String(p.currentAge + r5.t) : '–')).join('/'))
    expect(at(retired!, r5.t).heading).toBe(y5.text)
    expect(at(retired!, 999).scrubber.index).toBe(retired!.rows.length - 1)
  })

  it('a working household: the stop year marked, each year named working or after work stops; its pay check and own deposits on the map, with their notes', () => {
    const v = at(dip, null)
    expect(v.scrubber.stopIndex).toBeGreaterThan(0)
    expect(v.scrubber.years[0]!.text).toContain('a working year')
    expect(v.scrubber.years[v.scrubber.stopIndex!]!.text).toContain('no one working')
    const m = mapOf(v)
    const ids = m.nodes.map((n) => n.id)
    expect(ids).toContain('payroll')
    expect(ids).toContain('into-savings')
    for (const n of payCheckNotes(dip.meta, 'map')) expect(v.notes).toContain(n)
    expect(v.notes[0]).toBe(slots.mapsApproxNote(dip.meta.startCalendarYear))
    expect(v.notes).toContain(copy.mapsEmployerNote)
    // What "Income tax" holds is said only on a map that shows one beside the pay check's taxes.
    for (const taxPaid of [0, 5_000]) {
      const year0 = at({ ...dip, rows: dip.rows.map((r, k) => (k === 0 ? { ...r, taxPaid } : r)) }, null)
      expect(mapOf(year0).nodes.some((n) => n.id === 'income-tax'), `tax ${taxPaid}`).toBe(taxPaid > 0)
      expect(year0.notes.includes(copy.mapsIncomeTaxNote), `tax ${taxPaid}: its line`).toBe(taxPaid > 0)
    }
    // Never the employer-inclusive put-ins, never income tax folded with payroll.
    expect(ids.some((id) => id.startsWith('put-in-'))).toBe(false)
  })

  it('a group with one part draws as that part; a group with more draws its parts in the last column', () => {
    const m = mapOf(at(dip, null))
    const taxes = m.nodes.find((n) => n.id === 'taxes')!
    expect(taxes.column).toBe(2)
    expect(m.nodes.filter((n) => n.column === 3 && n.group === 'taxes').length).toBeGreaterThan(1)
    expect(m.nodes.find((n) => n.id === 'spending')!.column).toBe(2)
    for (const l of m.links) {
      expect(m.nodes.some((n) => n.id === l.from)).toBe(true)
      expect(m.nodes.some((n) => n.id === l.to)).toBe(true)
    }
  })

  it('names its future in the key sentence (a one-path view says so, plan 4.0)', () => {
    expect(mapOf(at(retired!, null)).key).toContain('in the steady market')
    const rough = seedRuns(['retired']).find((r) => r.view === 'rough')!
    expect(mapOf(at(rough, null)).key).toContain('in the rough market')
    // A marked total is "about" in the sentence: one hedge, never the map's own mark.
    expect(mapOf(at(rough, null)).totalIn).toMatch(/^~/)
    expect(mapOf(at(rough, null)).key).toContain(` about ${mapOf(at(rough, null)).totalIn.slice(1)} comes in`)
    expect(mapOf(at(rough, null)).key).not.toContain('~')
  })

  it('the moves inside savings stay off the map, said in words; Medicare’s surcharge is said, never a second node', () => {
    const r0 = retired!.rows[0]!
    const row: LedgerYearRow = { ...r0, conversion: 25_000, rmdToTaxable: 1_200, premiums: { ...r0.premiums, medicare: 6_120, irmaaSurcharge: 1_032 } }
    const v = at({ ...retired!, rows: [row] }, null)
    expect(v.notes).toContain(slots.mapsConversion('25,000'))
    expect(v.notes).toContain(copy.mapsRmdOff)
    expect(v.notes).toContain(slots.mapsIrmaa(formatTableDollars(6_120), formatTableDollars(1_032)))
    expect(mapOf(v).nodes.some((n) => n.id === 'irmaa' || n.id === 'conversion' || n.id === 'rmd-to-taxable')).toBe(false)
  })

  it('a year that does not balance draws the gap as its own named node on the short side, with its note', () => {
    const r0 = retired!.rows[0]!
    const moreIn: LedgerYearRow = { ...r0, socialSecurity: r0.socialSecurity + 5_000 }
    const out = mapOf(at({ ...retired!, rows: [moreIn] }, null))
    const gap = out.nodes.find((n) => n.id === 'gap')!
    expect(out.gap).toBe(true)
    expect(gap).toMatchObject({ name: copy.mapsGap, column: 2, group: 'gap' })
    expect(gap.dollars).toBeGreaterThanOrEqual(5_000 - 3)
    expect(at({ ...retired!, rows: [moreIn] }, null).notes).toContain(copy.mapsGapNote)
    expect(out.outTiles.at(-1)!.name).toBe(copy.mapsGap)
    const moreOut: LedgerYearRow = { ...r0, spending: (r0.spending ?? 0) + 5_000 }
    const inside = mapOf(at({ ...retired!, rows: [moreOut] }, null))
    expect(inside.nodes.find((n) => n.id === 'gap')!.column).toBe(0)
    expect(inside.inTiles.at(-1)!.name).toBe(copy.mapsGap)
    // Under the grain: no gap.
    const grain: LedgerYearRow = { ...r0, socialSecurity: r0.socialSecurity + MAP_GAP_MIN / 4 }
    expect(mapOf(at({ ...retired!, rows: [grain] }, null)).gap).toBe(false)
  })

  it('a negative part (an ACA year’s income tax below zero) is never called rounding: the printed sides’ difference is drawn as the gap, the tax never clamped', () => {
    const r0 = retired!.rows[0]!
    // Signed, the year still balances: the tax's swing to −$800 is moved into spending. Printed unsigned, the two sides
    // differ by twice the tax.
    const row: LedgerYearRow = { ...r0, taxPaid: -800, spending: (r0.spending ?? 0) + r0.taxPaid + 800 }
    const v = at({ ...retired!, rows: [row] }, null)
    const m = mapOf(v)
    expect(m.nodes.find((n) => n.id === 'income-tax')).toMatchObject({ dollars: 800, value: -800 })
    expect(m.gap).toBe(true)
    const gap = m.nodes.find((n) => n.id === 'gap')!
    expect(Math.abs(gap.dollars - 1_600)).toBeLessThanOrEqual(m.nodes.filter((n) => n.value !== null).length)
    expect(gap.column).toBe(0)
    expect(v.notes).toContain(copy.mapsGapNote)
    expect(v.notes).not.toContain(copy.mapsRoundingNote)
  })

  it('a year with payroll tax and no income tax on pay still carries the pay check’s notes, on Maps and under the Summary', () => {
    const run = seedRuns(['dateshort']).find((x) => x.view === 'steady')!
    const k = run.rows.findIndex((r) => r.workingYear !== undefined && formatTableDollars(r.workingYear.taxOnOutsideIncome) === '0' && formatTableDollars(r.workingYear.payrollTax) !== '0')
    expect(k, '[test setup] dateshort has a year with payroll tax and no income tax on pay').toBeGreaterThanOrEqual(0)
    const v = at(run, run.rows[k]!.t)
    expect(mapOf(v).nodes.some((n) => n.id === 'payroll')).toBe(true)
    expect(mapOf(v).nodes.some((n) => n.id === 'tax-on-pay')).toBe(false)
    for (const n of payCheckNotes(run.meta, 'map')) expect(v.notes).toContain(n)
    // The Summary: its pay check's notes ride a payroll column alone too (the run's every income tax on pay set to 0, so
    // that column drops out of the whole table).
    const noPayTax = run.rows.map((r) => (r.workingYear === undefined ? r : { ...r, workingYear: { ...r.workingYear, taxOnOutsideIncome: 0 } }))
    const sv = cashFlowsView(mapsInput({ ...run, rows: noPayTax }, { tab: 'summary' }))
    if (sv.body.kind !== 'table') throw new Error('no table')
    const shown = new Set(leavesOf(sv.body.columns).map((l) => l.id))
    expect(shown.has('payroll'), '[test setup] the Summary shows payroll').toBe(true)
    expect(shown.has('tax-on-pay'), '[test setup] and no income tax on pay').toBe(false)
    for (const n of payCheckNotes(run.meta)) expect(sv.footnotes).toContain(n)
  })

  it('an inheritance’s year (`dateinherit`, gap 5’s U5): it comes in under Other inflows by its own name and goes out under Planned saving, kept in taxable; the year balances, with its note; other years carry neither', () => {
    for (const run of seedRuns(['dateinherit'])) {
      const k = run.rows.findIndex((r) => (r.oneTimeIn ?? 0) > 0)
      expect(k, `[test setup] ${run.view}: dateinherit credits its inheritance in some year`).toBeGreaterThanOrEqual(0)
      const r = run.rows[k]!
      const v = at(run, r.t)
      const m = mapOf(v)
      const item = m.nodes.find((n) => n.id === 'other-inflows-0')!
      expect(item).toMatchObject({ name: run.meta.oneTime![0]!.name, column: 0, group: 'other-inflows', value: r.oneTimeInByItem![0] })
      expect(m.nodes.find((n) => n.id === 'one-time-kept')).toMatchObject({ name: copy.cashFlowsColOneTimeKept, group: 'saving', value: r.oneTimeIn })
      expect(m.gap).toBe(false)
      // Its tile follows Planned distribution's on the money-in side, named as the Summary's group.
      const tiles = m.inTiles.map((t) => t.id)
      expect(tiles.at(-1)).toBe('other-inflows')
      expect(m.inTiles.at(-1)!.name).toBe(copy.cashFlowsGroupOther)
      expect(v.notes).toContain(copy.mapsOneTimeKept)
      // The year before carries no part of it.
      const before = at(run, run.rows[k - 1]!.t)
      expect(mapOf(before).nodes.some((n) => n.group === 'other-inflows' || n.id === 'one-time-kept')).toBe(false)
      expect(before.notes).not.toContain(copy.mapsOneTimeKept)
      // The Summary's Other inflows cell, its drill's item column and the Additions table's taxable line, in that year.
      const cell = (over: Partial<CashFlowsInput>, id: string) => {
        const t = cashFlowsView(mapsInput(run, over)).body
        if (t.kind !== 'table') throw new Error('no table')
        return t.rows[k]!.cells[id]!.value
      }
      expect(cell({ tab: 'summary' }, 'other-inflows')).toBe(r.oneTimeIn)
      expect(cell({ tab: 'summary', drill: 'other' }, 'other-inflows-0')).toBe(r.oneTimeIn)
      expect(cell({ tab: 'summary', drill: 'saving' }, 'one-time-kept')).toBe(r.oneTimeIn)
      expect(cell({ tab: 'accounts', accounts: 'deposits' }, 'one-time-taxable')).toBe(r.oneTimeIn)
    }
  })

  it('a home sale’s year (`homesale`, gap 5’s U11): its kept money comes in named as kept from the sale and goes out kept in taxable; its taxed gain is a taxed-part line in the Income drill and a note on the map, never a node; the year balances', () => {
    for (const run of seedRuns(['homesale'])) {
      const k = run.rows.findIndex((r) => (r.oneTimeIn ?? 0) > 0)
      expect(k, `[test setup] ${run.view}: homesale credits its kept money in some year`).toBeGreaterThanOrEqual(0)
      const r = run.rows[k]!
      expect(r.homeSaleTaxedGain ?? 0, `[non-vacuity] ${run.view}: the seed's gain is above the couple's amount`).toBeGreaterThan(0)
      expect(run.meta.oneTime).toEqual([{ name: 'Selling the house', kind: 'homeSale' }])
      const v = at(run, r.t)
      const m = mapOf(v)
      expect(m.nodes.find((n) => n.id === 'other-inflows-0')).toMatchObject({ name: slots.cashFlowsOneTimeSaleItem('Selling the house'), group: 'other-inflows', value: r.oneTimeInByItem![0] })
      expect(m.nodes.find((n) => n.id === 'one-time-kept')).toMatchObject({ name: copy.cashFlowsColOneTimeKeptSale, group: 'saving', value: r.oneTimeIn })
      expect(m.gap).toBe(false)
      expect(v.notes).toContain(copy.mapsOneTimeKeptSale)
      expect(v.notes).toContain(slots.mapsHomeSaleTaxed(formatTableDollars(r.homeSaleTaxedGain!)))
      // The taxed gain is income with no money moved: no node of its own, and a sale is never called a gift.
      expect(m.nodes.some((n) => n.id === 'home-sale-taxed')).toBe(false)
      expect(v.notes.join(' ')).not.toMatch(/inheritance or gift/i)
      const table = (over: Partial<CashFlowsInput>) => {
        const t = cashFlowsView(mapsInput(run, over))
        if (t.body.kind !== 'table') throw new Error('no table')
        return { body: t.body, footnotes: t.footnotes }
      }
      const summary = table({ tab: 'summary' })
      expect(summary.body.rows[k]!.cells['other-inflows']!.value).toBe(r.oneTimeIn)
      expect(leavesOf(summary.body.columns).find((l) => l.id === 'other-inflows')!.header).toBe(copy.cashFlowsColOneTimeSale)
      const other = table({ tab: 'summary', drill: 'other' })
      expect(leavesOf(other.body.columns).find((l) => l.id === 'other-inflows-0')!.header).toBe(slots.cashFlowsOneTimeSaleItem('Selling the house'))
      expect(other.footnotes).toContain(copy.cashFlowsOneTimeNoteSale)
      // The Income drill's taxed-part line: the engine's one field, in the sale year only.
      const income = table({ tab: 'summary', drill: 'income' })
      expect(income.body.rows[k]!.cells['home-sale-taxed']!.value).toBe(r.homeSaleTaxedGain)
      expect(income.body.rows.filter((_, j) => j !== k).every((row) => row.cells['home-sale-taxed']!.value === null)).toBe(true)
      expect(income.footnotes).toContain(copy.cashFlowsHomeSaleTaxedNote)
      expect(cashFlowsView(mapsInput(run, { tab: 'accounts', accounts: 'deposits' })).body.kind === 'table').toBe(true)
    }
  })

  it('past losses in a home sale’s year (lane tax-b5): Maps and the Income drill say they come off its gain; without them neither does', () => {
    // The seed's couple is in North Carolina, whose tax takes the loss as the federal tax does; Pennsylvania's does not.
    for (const [loss, state] of [[undefined, 'NC'], [200_000, 'NC'], [200_000, 'PA']] as const) {
      const draft = { ...DEV_SEEDS.homesale, retirementState: state }
      const d = loss === undefined ? draft : { ...draft, lossCarryover: { amount: loss, year: draft.startCalendarYear } }
      const run = tableRunFor({ kind: 'headline', tier: 'final', draft: d, inputKey: 'k' } as unknown as ModelAnswer)
      if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('[test setup] no steady run')
      const { params, seed, options } = run.views.steady.request
      const res = simulate(params, seed, options)
      if (res.indeterminate || res.infeasible) throw new Error('[test setup] no rows')
      const it: Run = { name: 'homesale', meta: run.meta, view: 'steady', rows: res.distribution.ledgerRows!, after: res.distribution.ledgerAfterRunOut ?? null }
      const r = it.rows.find((x) => (x.homeSaleTaxedGain ?? 0) > 0)!
      const off = r.taxParts!.capitalLoss?.gains ?? 0
      expect(off > 100_000, 'the sale uses up most of the loss').toBe(loss !== undefined)
      const income = cashFlowsView(mapsInput(it, { tab: 'summary', drill: 'income' }))
      const mapNotes = at(it, r.t).notes
      if (loss === undefined) {
        expect(mapNotes.join(' ')).not.toMatch(/past losses/i)
        expect(income.footnotes.join(' ')).not.toMatch(/past losses/i)
      } else {
        expect(mapNotes).toContain(slots.mapsHomeSalePastLosses(formatTableDollars(off), state === 'NC'))
        expect(income.footnotes).toContain(state === 'NC' ? copy.cashFlowsHomeSalePastLossesNC : copy.cashFlowsHomeSalePastLosses)
      }
    }
  })

  it('read-only: Maps writes nothing, so a read-only view is the same view, with no action in it', () => {
    const v = at(dip, 3, { readOnly: true })
    expect(v).toEqual(at(dip, 3, { readOnly: false }))
    expect(JSON.stringify(v)).not.toMatch(/"(door|onClick|apply|keep|save|delete)"/i)
  })
})

describe('cashFlowsView — Maps as the first folder tab', () => {
  const [retired] = seedRuns(['retired'])
  const input = (over: Partial<CashFlowsInput> = {}): CashFlowsInput => ({
    tab: 'maps',
    drill: null,
    maps: { t: null, choice: 'flow' },
    readOnly: false,
    accounts: 'end',
    future: 'steady',
    pick: 'plan',
    offers: { working: null, kept: [], recommended: false, paired: 'New what-if' },
    plan: { kind: 'ready', rows: retired!.rows, after: null, meta: retired!.meta, updating: false, answerKey: 'k' },
    roughYears: { start: 1966, end: 1995, years: ROUGH_WINDOW_YEARS, dropStart: 1973 },
    wallCalendarYear: retired!.meta.startCalendarYear,
    stateClause: copy.verdictStateUnpricedNote,
    planPrice: null,
    ...over,
  })

  it('Maps first in the tabs; its body the map; its view select its title; no CSV; the page’s own lines and stopgaps ride', () => {
    const v = cashFlowsView(input())
    expect(v.tabs.items.map((i) => i.id)).toEqual(['maps', 'summary', 'net-worth', 'invested', 'accounts'])
    expect(v.body.kind).toBe('maps')
    expect(v.mapsSelect?.items.map((i) => i.value)).toEqual(['flow', 'breakdown'])
    expect(v.breadcrumb).toBeNull()
    expect(v.csv).toBeNull()
    expect(v.lines[0]).toBe(copy.workbenchSteadyWhat)
    expect(v.stopgaps).toContain(copy.verdictStateUnpricedNote)
    expect(v.footnotes[0]).toBe(slots.mapsApproxNote(retired!.meta.startCalendarYear))
    // No kinds line on either since his sit-down's note 25: a bank account is entered since note 13.
    const summary = cashFlowsView(input({ tab: 'summary' }))
    for (const s of [v.stopgaps, summary.stopgaps]) expect(s.join(' ')).not.toMatch(/bank account/i)
    expect(summary.footnotes[0]).toBe(copy.workbenchApproxNote)
    // An aged plan: the first year shown, not "row one".
    const aged = input({ wallCalendarYear: retired!.meta.startCalendarYear + 2 })
    expect(cashFlowsView(aged).lines).toContain(slots.mapsAged(retired!.meta.startCalendarYear))
    expect(cashFlowsView({ ...aged, tab: 'summary' }).lines).toContain(slots.workbenchAged(retired!.meta.startCalendarYear))
  })

  it('the Summary’s source key rides Maps: what each savings source holds, for the same run and future', () => {
    const v = cashFlowsView(input())
    expect(v.sourceKey.length).toBeGreaterThan(0)
    expect(v.sourceKey).toEqual(cashFlowsView(input({ tab: 'summary' })).sourceKey)
  })

  it('a working run’s stop line names these figures, never a table', () => {
    const dip = seedRuns(['dip']).find((r) => r.view === 'steady')!
    expect(dip.meta.stopYear, '[test setup] dip stops in a year').toBeDefined()
    const v = cashFlowsView(input({ plan: { kind: 'ready', rows: dip.rows, after: null, meta: dip.meta, updating: false, answerKey: 'k' } }))
    expect(v.lines).toContain(dip.meta.route === 'dated' ? slots.mapsStopsIn({ year: dip.meta.stopYear! }) : slots.mapsNoDate({ year: dip.meta.stopYear! }))
    // A plan whose spending style puts its date elsewhere: the same year, by what it is.
    const meta = { ...dip.meta, stopYear: 2031, track: 'floor', enteredStop: { kind: 'essentials', styleDatedElsewhere: true, style: 'guardrails' } } as const
    const styled = cashFlowsView(input({ plan: { kind: 'ready', rows: dip.rows, after: null, meta, updating: false, answerKey: 'k' } }))
    expect(styled.lines).toContain('In these figures, you stop working in 2031, the date for the essentials alone, without your Guardrails.')
    expect(styled.lines).toContain('With no one working, these figures count the essentials alone as spending.')
  })

  it('offers no "Your plan beside the what-if" (one map draws one run); a held pair reads your plan', () => {
    const v = cashFlowsView(input({ pick: 'paired' }))
    expect(v.planSelect.items.map((i) => i.value)).not.toContain('paired')
    expect(v.planSelect.value).toBe('plan')
    expect(cashFlowsView(input({ tab: 'summary' })).planSelect.items.map((i) => i.value)).toContain('paired')
  })

  it('every answer state shows as the Summary shows it; rows from before a change ride busy with the Updating line', () => {
    expect(cashFlowsView(input({ plan: { kind: 'loading' } })).body).toEqual({ kind: 'state', tone: 'status', words: copy.workbenchTableLoading })
    expect(cashFlowsView(input({ plan: { kind: 'error' } })).body).toEqual({ kind: 'state', tone: 'alert', words: copy.workbenchTableError })
    expect(cashFlowsView(input({ plan: { kind: 'withheld', words: copy.workbenchWithheldNoRun } })).body).toEqual({ kind: 'state', tone: 'status', words: copy.workbenchWithheldNoRun })
    const busy = cashFlowsView(input({ plan: { kind: 'ready', rows: retired!.rows, after: null, meta: retired!.meta, updating: true, answerKey: 'k' } }))
    expect(busy.body).toMatchObject({ kind: 'maps', busy: true })
    expect(busy.updating).toBe(copy.mapsUpdating)
  })
})
