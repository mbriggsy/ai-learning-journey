import { describe, expect, it } from 'vitest'
import { spendingBasisLine, stepDownLine } from '../survivorLines'

/*
 * THE SURVIVOR ROW'S TWO LINES, asserted on their one producer (Act 6's RC0) — the honesty law
 * `survivorSpendingBasisSeedGate.test.tsx` pins through the rendered page on every household with a survivor row. Briggsy's
 * sentence (RULED 2026-10-14, b9-toronto1), with U11's clause; the dollars through the app's $/month formatter (the
 * nearest $10, half up); and FAIL TO ABSENT (insight 044) — never "$0", "NaN" or "∞". The figures are that gate's
 * hand-derived rows (DND 012): the retired family's S $78,000 at r 0.75, `offtracktypical`'s $102,000, and the health seeds'
 * $4,958.33.
 */

const line = (survivor: string, together: string) =>
  `B9 starts from about $${survivor} a month of spending on your own (today: $${together} together).`

describe('the survivor row’s spending-basis line (ruled 2026-10-14)', () => {
  it('names both figures in his sentence, each rounded to the nearest $10, half up', () => {
    // 0.75 × 78,000 = 58,500 a year → $4,875.00 → "4,880"; 78,000 / 12 = $6,500.
    expect(spendingBasisLine({ survivorMonthlyReal: 58_500 / 12, coupleMonthlyReal: 78_000 / 12, steady: true }, null)).toBe(line('4,880', '6,500'))
    // 0.75 × 102,000 = 76,500 → $6,375.00 → "6,380" (the half rounds up).
    expect(spendingBasisLine({ survivorMonthlyReal: 76_500 / 12, coupleMonthlyReal: 102_000 / 12, steady: true }, null)).toBe(line('6,380', '8,500'))
    expect(spendingBasisLine({ survivorMonthlyReal: 4_958.33, coupleMonthlyReal: 6_500, steady: true }, null)).toBe(line('4,960', '6,500'))
  })

  it('U11’s cold read: the basis the survivor count is read on, where the plan holds a style (R8 and B16)', () => {
    // `offtracktypical` at a typed 4%: the line followed the Guardrails caption, so "This" bound to the style's reading.
    expect(spendingBasisLine({ survivorMonthlyReal: 76_500 / 12, coupleMonthlyReal: 102_000 / 12, steady: true }, { rule: 'Guardrails' })).toBe(
      'B9 starts from about $6,380 a month of spending on your own, without Guardrails (today: $8,500 together).',
    )
    // Two sides on two different styles: one line under both, naming neither alone.
    expect(spendingBasisLine({ survivorMonthlyReal: 58_500 / 12, coupleMonthlyReal: 78_000 / 12, steady: true }, 'either')).toBe(
      'B9 starts from about $4,880 a month of spending on your own, without either side’s spending style (today: $6,500 together).',
    )
  })

  it('FAILS TO ABSENT: no basis, a basis that is not steady, a non-finite figure, or either figure rounding to $0', () => {
    expect(spendingBasisLine(undefined, { rule: 'Guardrails' })).toBeNull()
    // The count holds a long-term care cost and the figure does not, so the line says so; no line, no care words.
    expect(spendingBasisLine({ survivorMonthlyReal: 4_875, coupleMonthlyReal: 6_500, steady: true }, null, false, true)).toBe(`${line('4,880', '6,500')} B9 adds your long-term care cost in the last years of life.`)
    expect(spendingBasisLine({ survivorMonthlyReal: 4_875, coupleMonthlyReal: 6_500, steady: true }, null, false, 'stops')).toBe(`${line('4,880', '6,500')} B9 adds your long-term care cost in the last years of life. Your retirement expenses stop once everyone still living is in a care home. The medical costs you pay yourself go on.`)
    expect(spendingBasisLine(undefined, null, false, true)).toBeNull()
    // A purchase is in the count and not in the figure either.
    const PURCHASES = 'B9 adds your purchases in the years you pay for them.'
    expect(spendingBasisLine({ survivorMonthlyReal: 4_875, coupleMonthlyReal: 6_500, steady: true }, null, false, false, true)).toBe(`${line('4,880', '6,500')} ${PURCHASES}`)
    expect(spendingBasisLine({ survivorMonthlyReal: 4_875, coupleMonthlyReal: 6_500, steady: true }, null, false, true, true)).toBe(`${line('4,880', '6,500')} B9 adds your long-term care cost in the last years of life. ${PURCHASES}`)
    expect(spendingBasisLine({ survivorMonthlyReal: 4_875, coupleMonthlyReal: 6_500, steady: false }, null)).toBeNull()
    expect(spendingBasisLine({ survivorMonthlyReal: Number.NaN, coupleMonthlyReal: 6_500, steady: true }, null)).toBeNull()
    expect(spendingBasisLine({ survivorMonthlyReal: 4_875, coupleMonthlyReal: Number.POSITIVE_INFINITY, steady: true }, null)).toBeNull()
    expect(spendingBasisLine({ survivorMonthlyReal: 4, coupleMonthlyReal: 6_500, steady: true }, null)).toBeNull()
    expect(spendingBasisLine({ survivorMonthlyReal: 4_875, coupleMonthlyReal: 0, steady: true }, null)).toBeNull()
  })
})

describe('the survivor row’s income step-down (B26 of the U11 cold read: both ends, one hedge each)', () => {
  it('gives the two ends the engine read, never the gap alone and never "about ~"', () => {
    // `budgetguardrails`' Cash Flows years: about $41,492 and $24,639 a year, $3,457.67 and $2,053.25 a month.
    const s = stepDownLine({ incomeStepDownMonthlyReal: 3_457.67 - 2_053.25, incomeBeforeStepMonthlyReal: 3_457.67, incomeAfterStepMonthlyReal: 2_053.25 })
    expect(s).toBe('If one of you is on your own later, your monthly income falls from about $3,460 to about $2,050. One Social Security benefit ends then. You also pay tax as a single filer.')
    expect(s).not.toMatch(/about ~|~\$/)
  })

  it('prints nothing for a drop that prints as $0, or ends that print alike', () => {
    expect(stepDownLine({ incomeStepDownMonthlyReal: 3, incomeBeforeStepMonthlyReal: 3_000, incomeAfterStepMonthlyReal: 2_997 })).toBeNull()
    expect(stepDownLine({ incomeStepDownMonthlyReal: 6, incomeBeforeStepMonthlyReal: 3_003, incomeAfterStepMonthlyReal: 2_997 })).toBeNull()
  })
})
