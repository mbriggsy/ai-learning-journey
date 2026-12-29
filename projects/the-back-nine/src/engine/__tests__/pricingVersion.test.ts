/**
 * THE ENGINE-PRICING LEDGER'S SHAPE (the engine-domain council, 2026-09-27 — `src/engine/pricingVersion.ts`).
 *
 * The ledger is the verdict-side record of the engine's OWN pricing changes; its one reader
 * (`deriveStaleness`'s `pricing` block) compares each row's SHIP day with a vault's `savedAt`. Every law
 * below is a property that reader leans on without re-checking it, so a malformed row would mis-speak a
 * saved household's re-entry note with no other test noticing:
 *   · versions 1..n with no gap, and `ENGINE_PRICING_VERSION` = the newest (append-only, never edited);
 *   · each `sinceEpochDay` IS its `shippedOn` (one date basis) and ship days never go backward;
 *   · the first row ships on or after 2026-07-09 — the day `savedAt` was introduced (77ed4fa7). The
 *     reader treats an ABSENT `savedAt` as "saved before every row"; that is a PROOF only while no row
 *     predates the stamp's own introduction;
 *   · families non-empty and unique per row; `states` present iff `stateTax` is declared;
 *   · a `reconfirm-input` row reaches Medicare ONLY (the reader keys the re-confirm on the Medicare
 *     exposure read and never on the row's families — a reconfirm row for any other family would be
 *     spoken as a Medicare sentence);
 *   · `solverCodeVersion` null only before the solver existed, then non-decreasing, never past the live
 *     `SOLVER_CODE_VERSION`;
 *   · the row-level `reach` qualifier is ABSENT on rows 1–11 (the reader takes their family reads
 *     verbatim, so they read exactly as before it existed) and names a real `PricingReach`;
 *   · `FIRST_UNAMBIGUOUS_SAVE_DAY` = the newest ship day + 1; the ledger array is frozen;
 *   · `PRICING_FAMILY_ORDER` (the ONE order the named method line speaks) covers every family once,
 *     Medicare LAST (its phrase carries its own trailing clause).
 *
 * The DRIFT half — "a pricer moved and nobody appended a row" — is `pricingWitness.test.ts`.
 */
import { describe, expect, it } from 'vitest'
import {
  ENGINE_PRICING_LEDGER,
  ENGINE_PRICING_VERSION,
  FIRST_UNAMBIGUOUS_SAVE_DAY,
  type PricingFamily,
  type PricingReach,
} from '@engine/pricingVersion'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { SOLVER_CODE_VERSION } from '@engine/solver/solverCodeVersion'
import { PRICING_FAMILY_ORDER } from '@store/staleness'

/** Every family, as a `Record` literal: a new `PricingFamily` member is a COMPILE error here until it is
 *  listed, so the order/coverage arms below can never be silently narrower than the type. */
const FAMILY_SET: Readonly<Record<PricingFamily, true>> = {
  tax: true,
  stateTax: true,
  medicare: true,
  aca: true,
  contributions: true,
  spending: true,
  socialSecurity: true,
  cash: true,
  lifespans: true,
}
const ALL_FAMILIES = Object.keys(FAMILY_SET) as readonly PricingFamily[]
/** Every reach qualifier, the same compile-time-exhaustive way. */
const REACH_SET: Readonly<Record<PricingReach, true>> = { 'working-years': true, 'spousal-part': true, 'state-deductions': true, 'first-year-65': true, 'carried-check': true }
const ALL_REACHES = Object.keys(REACH_SET) as readonly PricingReach[]
/** The rows that shipped before the row-level reach existed (2026-10-20) — append-only, so pinned here. */
const PRE_REACH_ROWS = 11

/** An independent civil-date → epoch-day path (the `Date` global is test-legal here) — the ledger's own
 *  helper is Hinnant's days_from_civil, so agreeing with the UTC calendar is a second opinion. */
const utcEpochDay = (iso: string): number => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number]
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
}

/** The day `savedAt` began to be persisted (77ed4fa7) — the absent-`savedAt` proof's premise. */
const SAVED_AT_INTRODUCED = '2026-07-09'

describe('ENGINE_PRICING_LEDGER — the append-only shape the staleness reader leans on', () => {
  const rows = ENGINE_PRICING_LEDGER
  const newest = rows[rows.length - 1]!

  it('is non-empty, and its versions run 1..n with no gap; ENGINE_PRICING_VERSION is the newest row’s', () => {
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.map((r) => r.version)).toEqual(rows.map((_, i) => i + 1))
    expect(ENGINE_PRICING_VERSION).toBe(newest.version)
    expect(ENGINE_PRICING_VERSION).toBe(rows.length)
  })

  it('each sinceEpochDay IS its shippedOn (both calendar paths agree), and ship days never go backward', () => {
    for (const r of rows) {
      expect(r.shippedOn, `v${r.version}`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(r.sinceEpochDay, `v${r.version}: the ledger's own date helper`).toBe(epochDayFromIsoDate(r.shippedOn))
      expect(r.sinceEpochDay, `v${r.version}: the UTC calendar`).toBe(utcEpochDay(r.shippedOn))
    }
    for (let i = 1; i < rows.length; i++) {
      expect(
        rows[i]!.sinceEpochDay,
        `v${rows[i]!.version} ships before v${rows[i - 1]!.version} — an appended row cannot predate the one before it`,
      ).toBeGreaterThanOrEqual(rows[i - 1]!.sinceEpochDay)
    }
  })

  it('the first row ships on or after 2026-07-09 — the day `savedAt` was introduced, so an ABSENT savedAt provably predates every row', () => {
    // If a row R shipped BEFORE the stamp existed, a vault saved after R but before 2026-07-09 carries no
    // `savedAt`, and the reader would tell it R's method changed "since your save" — code that already
    // figured that save. "Absent ⇒ crossed every row" is a proof only while no row predates the stamp.
    expect(rows[0]!.sinceEpochDay).toBeGreaterThanOrEqual(epochDayFromIsoDate(SAVED_AT_INTRODUCED))
  })

  it('every row names at least one family, never the same family twice, and only real families', () => {
    for (const r of rows) {
      expect(r.families.length, `v${r.version}`).toBeGreaterThan(0)
      expect(new Set(r.families).size, `v${r.version}: a duplicated family`).toBe(r.families.length)
      for (const f of r.families) expect(ALL_FAMILIES, `v${r.version}: ${f}`).toContain(f)
    }
  })

  it('`states` is present iff the row declares stateTax — and then non-empty (a PA household is never told NC’s profile moved)', () => {
    for (const r of rows) {
      const declaresState = r.families.includes('stateTax')
      expect(r.states !== undefined, `v${r.version}: states present ⇔ stateTax declared`).toBe(declaresState)
      if (declaresState) expect(r.states!.length, `v${r.version}: an empty states list names no household`).toBeGreaterThan(0)
    }
    // Non-vacuity: the biconditional is exercised on BOTH sides by the shipped ledger.
    expect(rows.some((r) => r.families.includes('stateTax'))).toBe(true)
    expect(rows.some((r) => !r.families.includes('stateTax'))).toBe(true)
  })

  it('a reconfirm-input row declares Medicare ONLY — the reader asks the Medicare spending re-confirm off the Medicare exposure, never off the row’s families', () => {
    const reconfirm = rows.filter((r) => r.kind === 'reconfirm-input')
    expect(reconfirm.length, 'the shipped ledger carries the 2026-07-10 / -11 Medicare flips').toBeGreaterThan(0)
    for (const r of reconfirm) expect(r.families, `v${r.version}`).toEqual(['medicare'])
    for (const r of rows) expect(['reprice', 'reconfirm-input'], `v${r.version}`).toContain(r.kind)
  })

  it('every row carries its audit trail (commits + what) — never rendered, but the next reader needs it', () => {
    for (const r of rows) {
      expect(r.commits.length, `v${r.version}`).toBeGreaterThan(0)
      expect(r.what.trim().length, `v${r.version}`).toBeGreaterThan(0)
    }
  })

  it('solverCodeVersion: null only BEFORE the first non-null (pre-solver rows), non-decreasing after, never past SOLVER_CODE_VERSION', () => {
    const firstNonNull = rows.findIndex((r) => r.solverCodeVersion !== null)
    expect(firstNonNull, 'the solver era has begun in the ledger').toBeGreaterThanOrEqual(0)
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i]!.solverCodeVersion
      if (i < firstNonNull) expect(v, `v${rows[i]!.version} predates the solver`).toBeNull()
      else {
        expect(v, `v${rows[i]!.version}: a null after the solver existed`).not.toBeNull()
        expect(Number.isInteger(v), `v${rows[i]!.version}`).toBe(true)
        expect(v!, `v${rows[i]!.version} exceeds the live solver`).toBeLessThanOrEqual(SOLVER_CODE_VERSION)
        if (i > firstNonNull) {
          expect(v!, `v${rows[i]!.version} steps the solver version backward`).toBeGreaterThanOrEqual(
            rows[i - 1]!.solverCodeVersion!,
          )
        }
      }
    }
  })

  it('PIN (moves with the next solver bump): the solver is at 44 (deaths before 65, a scored reprice, WITH ledger row v38); 43 (a loan a home sale pays off, scored, with no row: no family names it); 42 (Medicare’s surcharge reads a working year’s pay less what the tax leaves out, a scored reprice, WITH ledger row v37); 41 (a spousal check held back in December never takes the first year alone below zero, a scored reprice, WITH ledger row v36); 40 (a plan’s first year split at a 65th birthday, a scored reprice, WITH ledger row v35); 39 (a past loss, giving from an IRA and North Carolina’s own list lower its tax, a scored reprice, WITH ledger row v34); 38 (money in cash earns a cash return, a scored reprice, WITH ledger row v33); 37 (a spousal part cut by the age it starts, delayed credits off it, a scored reprice, WITH ledger row v32); 36 (a marketplace plan priced by the age on January 1, a scored reprice, WITH ledger row v31); 35 (the printed 2027 figures, keyed by year, a scored reprice, WITH ledger row v30); 34 (a retired year’s income above its spending pays that year’s bills, a scored reprice, WITH ledger row v29); 33 (a couple’s pre-tax draw comes from each person’s required withdrawal first, a scored reprice, WITH ledger row v28); 32 (the brackets and the deduction rise slower than prices, a scored reprice, WITH ledger row v27); 31 (the extras and out-of-pocket medical grow, a scored reprice, WITH ledger row v26); 30 (marketplace premiums outgrow prices, a scored reprice, WITH ledger row v25); 29 (prices rise 2.41% a year to 2035, a scored reprice, WITH ledger row v24); 28 (a year on the 100% poverty line pays and funds the full premium, a scored reprice, WITH ledger row v23); 27 (the bracket-fill rails count the gain the taxable draw after the fill realizes, a scored reprice, WITH ledger row v22); 26 (the bracket-fill marketplace rail gives the RMD’s free fill where the RMD alone is over the limit, a scored reprice, WITH ledger row v21); 25 (the marketplace anchor judged in the run’s own sum — ranking logic only, NO row); 24 (the inherited split’s shortfall read from the balances, a scored reprice, WITH ledger row v20); 23 (the bracket-fill marketplace rail landed in the solve’s own sum, a scored reprice, WITH ledger row v19); 22 (gap 6’s U5 step (4): the published-line Medicare aim, a scored reprice, WITH ledger row v18); 21 (gap 6’s U5 step (2): the Medicare surcharge lines in the statute’s form, a scored reprice, WITH ledger row v17); 20 (gap 6’s U12: the marketplace limit by coverage year, a scored reprice, WITH ledger row v16); 19 (gap 6’s U3: the household’s line plan rides the roster as its user baseline — ranking logic only, NO row); 18 (the conversion demotion also reads the best plan that converts nothing — grade logic only, NO row); 17 shipped WITH ledger row v15 (the yearly yield charged, a scored reprice; 16 shipped WITH v14, the taxable basis follows prices; 15 WITH v13, the 3.8% surtax); there is NO ledger row for 12, 13, 14, 18, 19 or 25 (12: the RIB-LIM order — Social Security income, which no family names; 13: U12’s inherited withdrawal in the anchors and rails, ranking logic only; 14: gap 5’s U9 home-sale gain in the anchors and rails, a run without a sale pricing byte for byte); the survivor-medical lean (v11) shipped WITH 11, and the working-year tax floor (v12) records 11 WITHOUT a bump — it is unscored', () => {
    const newestReprice = [...rows].reverse().find((r) => r.kind === 'reprice')!
    expect(
      {
        solverCodeVersion: SOLVER_CODE_VERSION,
        newestRepriceVersion: newestReprice.version,
        newestRepriceRow: newestReprice.solverCodeVersion,
        survivorLeanRow: rows.find((r) => r.version === 11)?.solverCodeVersion,
      },
      'The budgetless survivor-medical lean (ledger v11, the `spending` family, 2026-10-08 council) is a SCORED pricing ' +
        'change — every candidate’s survivor-year spend moves, and Tier 1 ranks on survival — so it bumped ' +
        'SOLVER_CODE_VERSION 10 → 11 AND recorded 11 on its row. (Before it: the IRMAA growth base shipped with 7; v8, v9 ' +
        'and v10 were ranking logic only and appended no row.) The working-year tax floor (ledger v12, 2026-10-20) is an ' +
        'UNSCORED pricing change (the plan’s KTD9): the solver and the spend solve run only on the all-retired spine, ' +
        'which has no living worker and so never a clamped working year — it records the live 11 and bumps nothing (a ' +
        'bump would demote every retired household’s saved recommendation for a change that cannot reach it). This pin ' +
        'MOVES with the next solver bump: a SCORED pricing change bumps the solver AND appends a ledger row recording ' +
        'that same version (re-pin both numbers together); an UNSCORED one appends a row at the live version; a solver ' +
        'bump that is not a pricing change (ranking logic only) appends no row — re-pin only `solverCodeVersion` and ' +
        'say why in the commit. SOLVER 12 (2026-10-27) is the third kind’s sibling: a scored ENGINE change (the ' +
        'survivor benefit’s RIB-LIM now applies after the age reduction, `socialSecurityBenefit.survivorBenefitAnnual`) ' +
        'that is no pricer’s output, so no family can name it — never folded into `tax` to find one (the register’s ' +
        '*The engine-pricing ledger cannot name a date-route or spending-figure change…* carries it beside 8d4d4e58 and ' +
        '6e4c065d). It appends no row; only `solverCodeVersion` moved. SOLVER 13 (2026-11-27, the Act 5 plan’s U12 ' +
        'slice 2) is ranking logic only: an inherited IRA’s committed withdrawal reaches the anchors and the bracket-fill ' +
        'rails, no pricer moved and no saved plan can hold one before U13 — no row. SOLVER 14 (2026-11-28, gap 5’s U9) ' +
        'is the same kind: a home sale’s taxed slice reaches the anchors and the bracket-fill rails as a committed gain; ' +
        'a run without a sale prices byte for byte and no saved plan can hold a sale’s figures before U10 — no row. ' +
        'SOLVER 15 (2026-11-29, the surtax build’s U3) is the first kind again: the 3.8% surtax is a SCORED pricing change ' +
        '(a conversion or IRA draw over the line pays it where the MAGI side binds), so it bumped 14 → 15 AND appended ledger ' +
        'row v13 recording 15. SOLVER 16 (2026-12-02, the yearly yield build’s commit A) is the first kind once more: the ' +
        'taxable basis divided by the price step each year is a SCORED pricing change (every taxable draw after year 0 ' +
        'realizes more gain), so it bumped 15 → 16 AND appended ledger row v14 recording 16. SOLVER 17 (2026-12-02, the ' +
        'yearly yield build’s commit B) is the first kind again: a taxable account’s yearly interest and dividends ' +
        'charged in every year is a SCORED pricing change, so it bumped 16 → 17 AND appended ledger row v15 recording 17. ' +
        'SOLVER 18 (2026-12-02, council wf_61a00a4d-cc4) is the third kind: the conversion-near-tie demotion also reads ' +
        'the best-ranked plan that converts nothing where the runner-up converts too — a GRADE change, no pricer moved, ' +
        'so no row; only `solverCodeVersion` moved (v15’s `what` already names the re-key at solver 18). SOLVER 19 ' +
        '(2026-12-03, gap 6’s U3) is the third kind again: the household’s Roth plan can fill to a line and rides ' +
        'the roster as its user baseline (the id’s line token, the plan comparisons and the tie-break learn the line) — ' +
        'ranking logic only, no pricer moved and no saved plan can hold a line before schema 13, so no row; only ' +
        '`solverCodeVersion` moved. SOLVER 20 (2026-12-04, gap 6’s U12) is the first kind again: the poverty guidelines ' +
        'and the contribution table read for each year’s own coverage year (and the raw cliff compare) is a SCORED pricing ' +
        'change (every candidate with a 2027-on marketplace year pays a different premium, and the marketplace anchor fills ' +
        'each year to its own limit), so it bumped 19 → 20 AND appended ledger row v16 recording 20. SOLVER 21 (2026-12-04, ' +
        'gap 6’s U5 step (2)) is the first kind again: every Medicare surcharge line after bill 2026 built in the statute’s ' +
        'form (the statutory amount indexed by the realized CPI-U, rounded after) is a SCORED pricing change (every bill, ' +
        'Medicare rail and anchor that reads a moved line re-prices or re-aims), so it bumped 20 → 21 AND appended ledger ' +
        'row v17 recording 21. SOLVER 22 (2026-12-04, gap 6’s U5 step (4)) is the first kind again: every Medicare rail, ' +
        'anchor and line fill aiming at the line already printed (bill Y + 1’s for income year Y) is a SCORED change (the ' +
        'Medicare anchors’ amounts and every bracket-fill draw that binds at a Medicare rail move), so it bumped 21 → 22 AND ' +
        'appended ledger row v18 recording 22. SOLVER 23 (2026-12-07, b9-cloud-21) is the first kind again: the ' +
        'bracket-fill marketplace rail judged in the solve’s own sum is a SCORED change for the households it reaches (a ' +
        'year re-summed one float step over the limit paid its whole premium), so it bumped 22 → 23 AND appended ledger ' +
        'row v19 recording 23. SOLVER 24 (2026-12-07, U11 round 3) is the first kind again: the inherited split’s ' +
        'shortfall read from the balances (its re-sum’s dust charged a whole premium) is a SCORED change for the ' +
        'households it reaches, so it bumped 23 → 24 AND appended ledger row v20 recording 24. SOLVER 25 (2026-12-07, ' +
        'b9-cloud-22) is the third kind: the marketplace anchor judged in the run’s own sum (a home sale’s gain before ' +
        'Social Security, a yield’s ordinary part last) moves an anchored amount by $1 where its old sum held a dollar ' +
        'the run read over — ranking logic only, no pricer moved, so no row; only `solverCodeVersion` moved. SOLVER 26 ' +
        '(2026-12-07, b9-cloud-22) is the first kind again: the bracket-fill marketplace rail’s committed-over branch ' +
        'gives the RMD’s own free fill, never a $0 draw ceiling (the year spent taxable savings at a gain before the ' +
        'RMD’s cash) — a SCORED change for the households it reaches, so it bumped 25 → 26 AND appended ledger row v21 ' +
        'recording 26. SOLVER 27 (2026-12-07, b9-cloud-24) is the first kind again: the bracket-fill rails count the gain ' +
        'the taxable draw after the fill realizes (a marketplace year lost its whole discount, a Medicare year paid the ' +
        'step its rail was there to hold) — a SCORED change, so it bumped 26 → 27 AND appended ledger row v22 recording 27. ' +
        'SOLVER 28 (2026-12-19, the finish plan’s step 7) is the first kind again: a marketplace year on the 100% poverty ' +
        'line pays and funds the full premium, with pay or without (it funded thousands less than it charged) — a SCORED ' +
        'change, so it bumped 27 → 28 AND appended ledger row v23 recording 28. SOLVER 29 (2026-12-19, the finish plan’s ' +
        'step 8) is the first kind again: the one price path rises 2.41% a year to 2035, not 3.2% — a SCORED change, so it ' +
        'bumped 28 → 29 AND appended ledger row v24 recording 29. SOLVER 33 (2026-12-23) is the first kind again: a couple’s ' +
        'pre-tax draw comes from each person’s required withdrawal first (more left pre-tax than the year taxed) — a SCORED ' +
        'change, so it bumped 32 → 33 AND appended ledger row v28 recording 33. SOLVER 35 (2026-12-23, the finish plan’s ' +
        'step 4) is the first kind again: every year from 2027 reads the printed 2027 brackets, deduction and gains lines, ' +
        'so every candidate’s tax and the bracket tops a fill aims at move — a SCORED change, so it bumped 34 → 35 AND ' +
        'appended ledger row v30 recording 35. SOLVER 36 (2026-12-24) is the first kind again: a marketplace plan is priced ' +
        'by the age on January 1 — a SCORED change, so it bumped 35 → 36 AND appended ledger row v31 recording 36. SOLVER 37 ' +
        '(2026-12-24) is the first kind again: a spousal part is cut by the age it starts, and delayed credits come off it — a ' +
        'SCORED change, so it bumped 36 → 37 AND appended ledger row v32 recording 37. SOLVER 38 (2026-12-24) is the first kind again: money ' +
        'in cash earns one cash return with no swing — a SCORED change, so it bumped 37 → 38 AND appended ledger row v33 recording 38. ' +
        'SOLVER 39 (2026-12-24) is the first kind again: North Carolina’s tax takes a past loss, giving from an IRA and the state’s own ' +
        'itemized list — a SCORED change, so it bumped 38 → 39 AND appended ledger row v34 recording 39. ' +
        'SOLVER 40 (2026-12-24) is the first kind again: a plan’s first year is split at a 65th birthday where B9 holds what the ' +
        'months before it cost — a SCORED change, so it bumped 39 → 40 AND appended ledger row v35 recording 40. ' +
        'SOLVER 41 (2026-12-24) is the first kind again: a spousal check held back in December never takes the first year alone below ' +
        'zero — a SCORED change, so it bumped 40 → 41 AND appended ledger row v36 recording 41. ' +
        'SOLVER 42 (2026-12-24) is the first kind again: Medicare’s surcharge reads a working year’s pay less the deposits and premiums ' +
        'the tax leaves out — a SCORED change on a plan with someone still working, so it bumped 41 → 42 AND appended ledger row v37 recording 42. ' +
        'SOLVER 43 (2026-12-28) has no row: a loan a home sale pays off is a change no family names, scored on a plan that holds the pair, so it bumped 42 → 43 alone. ' +
        'SOLVER 44 is the first kind again: a death can fall before 65, and such a future prices its own cover — a SCORED change on a plan with ' +
        'someone under 65 or someone at work, so it bumped 43 → 44 AND appended ledger row v38 recording 44.',
    ).toEqual({ solverCodeVersion: 44, newestRepriceVersion: 38, newestRepriceRow: 44, survivorLeanRow: 11 })
  })

  it('the row-level `reach` is ABSENT on every row that shipped before it existed (v1–v11) — the reader takes those rows’ family reads verbatim', () => {
    expect(rows.length, 'premise: the reach-era rows exist').toBeGreaterThan(PRE_REACH_ROWS)
    for (const r of rows.slice(0, PRE_REACH_ROWS)) expect(r.reach, `v${r.version}`).toBeUndefined()
    // Every reach that IS declared is a real qualifier (the reader's read table is exhaustive by type).
    for (const r of rows) if (r.reach !== undefined) expect(ALL_REACHES, `v${r.version}: ${r.reach}`).toContain(r.reach)
  })

  it('v12 — the working-year tax floor: a reprice of `tax` + NC’s `stateTax`, gated row-wide on the `working-years` reach, shipped 2026-10-21 at solver 11', () => {
    const v12 = rows.find((r) => r.version === 12)
    expect(v12, 'the row exists').toBeDefined()
    expect({
      kind: v12!.kind,
      families: v12!.families,
      states: v12!.states,
      reach: v12!.reach,
      shippedOn: v12!.shippedOn,
      solverCodeVersion: v12!.solverCodeVersion,
    }).toEqual({
      kind: 'reprice',
      families: ['tax', 'stateTax'],
      states: ['NC'],
      reach: 'working-years',
      shippedOn: '2026-10-21',
      solverCodeVersion: 11,
    })
    // The `what` carries the plan's three KTD8 residuals for the next reader (never rendered).
    expect(v12!.what).toMatch(/no draw funds SS’s tax there/)
    expect(v12!.what).toMatch(/second-order Medicare move/)
    expect(v12!.what).toMatch(/stale-PWA residual/)
    // The copy law reaches the ledger's prose too: the floor is described by HOW it is modeled.
    expect(v12!.what).not.toMatch(/conservative|worst case|\bfixed\b/i)
  })

  it('v13 — the 3.8% surtax: a reprice of `tax` alone, no reach qualifier, shipped 2026-11-29 at solver 15, R10’s residuals in its `what`', () => {
    const v13 = rows.find((r) => r.version === 13)
    expect(v13, 'the row exists').toBeDefined()
    expect({
      kind: v13!.kind,
      families: v13!.families,
      states: v13!.states,
      reach: v13!.reach,
      shippedOn: v13!.shippedOn,
      solverCodeVersion: v13!.solverCodeVersion,
    }).toEqual({ kind: 'reprice', families: ['tax'], states: undefined, reach: undefined, shippedOn: '2026-11-29', solverCodeVersion: 15 })
    // R10's residuals, each with its direction, for the next reader (never rendered; KTD8).
    for (const residual of [
      /yearly yield of a taxable account nothing is drawn from \(rosy/,
      /lines 9a to 10’s allocable deductions \(gloomy\)/,
      /\$3,000 capital-loss offset \(gloomy\)/,
      /`other` counted as investment income until the household is asked \(gloomy\)/,
      /no surviving-spouse status for a widow\(er\) with a dependent child \(gloomy\)/,
      /investment income asked only of members still working \(rosy, pre-existing\)/,
      /exclusion ratio that never ends \(rosy, pre-existing\)/,
      /cost basis held in today’s dollars \(rosy, pre-existing\)/,
    ]) {
      expect(v13!.what).toMatch(residual)
    }
    expect(v13!.what).not.toMatch(/conservative|worst case|\bfixed\b/i)
  })

  it('v14 — the taxable basis follows prices: a reprice of `tax` and NC’s and PA’s `stateTax`, no reach qualifier, shipped 2026-12-02 at solver 16, the aged-plant residual in its `what`', () => {
    const v14 = rows.find((r) => r.version === 14)
    expect(v14, 'the row exists').toBeDefined()
    expect({
      kind: v14!.kind,
      families: v14!.families,
      states: v14!.states,
      reach: v14!.reach,
      shippedOn: v14!.shippedOn,
      solverCodeVersion: v14!.solverCodeVersion,
    }).toEqual({ kind: 'reprice', families: ['tax', 'stateTax'], states: ['NC', 'PA'], reach: undefined, shippedOn: '2026-12-02', solverCodeVersion: 16 })
    // The plan's R21 residual for commit A, with its direction (never rendered), and the marketplace and Medicare moves
    // named as riding `tax` (row v5's precedent), so the next reader knows why `aca` and `medicare` are absent.
    expect(v14!.what).toMatch(/a plan built before the index’s anchor year keeps its basis flat until the anchor.*\(rosy, aged plants only\)/)
    expect(v14!.what).toMatch(/ride `tax`, as row v5’s/)
    expect(v14!.what).not.toMatch(/conservative|worst case|\bfixed\b/i)
  })

  it('v15 — the yearly yield charged: a reprice of `tax`, NC’s and PA’s `stateTax`, `aca` and `medicare`, no reach qualifier, shipped 2026-12-02 at solver 17, every R21 residual named with its direction', () => {
    const v15 = rows.find((r) => r.version === 15)
    expect(v15, 'the row exists').toBeDefined()
    expect({
      kind: v15!.kind,
      families: v15!.families,
      states: v15!.states,
      reach: v15!.reach,
      shippedOn: v15!.shippedOn,
      solverCodeVersion: v15!.solverCodeVersion,
    }).toEqual({ kind: 'reprice', families: ['tax', 'stateTax', 'aca', 'medicare'], states: ['NC', 'PA'], reach: undefined, shippedOn: '2026-12-02', solverCodeVersion: 17 })
    // The plan's R21 residuals, each with its direction (never rendered), so no reader takes the row as total.
    for (const residual of [
      /yield on dollars drawn at the year’s top/,
      /arrival-year yield/,
      /basis that passes its value/,
      /per-account mix.*rosy.*gloomy/,
      /international.*\(rosy/,
      /Treasury-interest state exemption.*\(gloomy/,
      /another state’s.*bonds.*\(rosy/,
      /§199A.*foreign tax credit.*\(gloomy/,
      /§1250.*holding period.*\(rosy, small/,
      /rates and mix held.*\(either way/,
      /target-date fund.*cash sleeve/,
      /built before the index’s anchor year.*\(rosy, aged plants only/,
      /deposits into a typed account.*\(either way/,
      /box 10.*\(rosy, rare/,
      /1099-OID.*\(rosy, typed accounts only.*bond-premium.*\(gloomy/,
      /funded or emptied during its tax year.*\(rosy when funded, gloomy when emptied/,
      /Measured at the crown re-read.*`surplus`.*`order`.*`health`.*exact tie for second.*wf_61a00a4d-cc4.*solver 18/,
    ]) {
      expect(v15!.what, String(residual)).toMatch(residual)
    }
    expect(v15!.what).not.toMatch(/conservative|worst case|\bfixed\b/i)
  })

  it('v17 — the Medicare surcharge lines in the statute’s form: a reprice of `medicare` alone, no reach qualifier, shipped 2026-12-04 at solver 21, its residuals named with their directions', () => {
    const v17 = rows.find((r) => r.version === 17)
    expect(v17, 'the row exists').toBeDefined()
    expect({
      kind: v17!.kind,
      families: v17!.families,
      states: v17!.states,
      reach: v17!.reach,
      shippedOn: v17!.shippedOn,
      solverCodeVersion: v17!.solverCodeVersion,
    }).toEqual({ kind: 'reprice', families: ['medicare'], states: undefined, reach: undefined, shippedOn: '2026-12-04', solverCodeVersion: 21 })
    for (const residual of [
      /every table CMS printed for 2020–2027, all 32 lines/,
      /\$176,000 → \$177,000/,
      /four-place factor.*truncated to four places.*\(either way, \$1,000\)/,
      /Trustees’ CPI-W path for CPI-U.*\(either way; `cpiUWindow\.reverify\.tripwire\.test\.ts`/,
      /stale-PWA residual \(1\)/,
    ]) {
      expect(v17!.what, String(residual)).toMatch(residual)
    }
    expect(v17!.what).not.toMatch(/conservative|worst case|\bfixed\b/i)
  })

  it('v18 — the published-line Medicare aim: a reprice of all four families (NC and PA named), no reach qualifier, shipped 2026-12-04 at solver 22, its residuals named with their directions', () => {
    const v18 = rows.find((r) => r.version === 18)
    expect(v18, 'the row exists').toBeDefined()
    expect({
      kind: v18!.kind,
      families: v18!.families,
      states: v18!.states,
      reach: v18!.reach,
      shippedOn: v18!.shippedOn,
      solverCodeVersion: v18!.solverCodeVersion,
    }).toEqual({ kind: 'reprice', families: ['tax', 'stateTax', 'aca', 'medicare'], states: ['NC', 'PA'], reach: undefined, shippedOn: '2026-12-04', solverCodeVersion: 22 })
    for (const residual of [
      /bill Y \+ 1’s line/,
      /\$224,000, CMS’s printed 2027 line/,
      /prices fall between the two Augusts or the law changes/,
      /one plan decided today.*\(rosy, flat or near-flat prices only\)/,
      /realized by a taxable draw made after the fill.*\(rosy where it passes the line/,
      /stale-PWA residual \(1\)/,
    ]) {
      expect(v18!.what, String(residual)).toMatch(residual)
    }
    expect(v18!.what).not.toMatch(/conservative|worst case|\bfixed\b/i)
  })

  it('FIRST_UNAMBIGUOUS_SAVE_DAY is the day AFTER the newest ship day (a save ON a ship day is the ambiguous day)', () => {
    expect(FIRST_UNAMBIGUOUS_SAVE_DAY).toBe(newest.sinceEpochDay + 1)
    expect(FIRST_UNAMBIGUOUS_SAVE_DAY).toBe(Math.max(...rows.map((r) => r.sinceEpochDay)) + 1)
  })

  it('the ledger array is frozen — a runtime push/splice cannot rewrite a saved vault’s disclosure', () => {
    expect(Object.isFrozen(ENGINE_PRICING_LEDGER)).toBe(true)
  })
})

describe('PRICING_FAMILY_ORDER — the one order the named method line speaks', () => {
  it('lists every PricingFamily exactly once', () => {
    expect(PRICING_FAMILY_ORDER).toHaveLength(ALL_FAMILIES.length)
    expect(new Set(PRICING_FAMILY_ORDER).size).toBe(PRICING_FAMILY_ORDER.length)
    expect([...PRICING_FAMILY_ORDER].sort()).toEqual([...ALL_FAMILIES].sort())
  })

  it('speaks Medicare LAST — its phrase ends in its own clause ("including the income levels…"), so any family after it would read as part of that clause', () => {
    expect(PRICING_FAMILY_ORDER[PRICING_FAMILY_ORDER.length - 1]).toBe('medicare')
  })
})
