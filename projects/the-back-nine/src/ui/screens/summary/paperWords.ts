/**
 * src/ui/screens/summary/paperWords.ts: a screen's sentence in the form paper can carry. Pure.
 *
 * The printed summary writes no second wording: it prints what each page's own composer says. But a sentence that sends
 * him to a page, a box or a button means nothing on paper. So each such sentence is named here: dropped where the fact it
 * holds is printed elsewhere on the page (or it holds none), and put in its plain form where it holds one. A sentence this
 * file does not name prints as the screen has it; `summaryPageView.test.ts` sweeps every dev household for one that points.
 */

/** Whole paragraphs about something this page does not print: the rings, Probability's own facts, and the two Settings rows
 *  that compare B9's styles with RightCapital's. And each year's own size of the pre-tax money, required or set, that only moved
 *  (never an inherited IRA's, which that note doesn't cover): the table's note says once that neither total counts it, and no column here holds it. */
const NOT_ON_PAPER: readonly RegExp[] = [/^Your answer and the rings use /, /^On Probability, /, /^Two rows say how B9 works out each style/, /^\d{4}: This year didn’t need about \$[\d,]+ of (?:the required withdrawal|the money drawn from pre-tax)\./]

/** Sentences that only point. */
const POINTS: readonly RegExp[] = [
  /\bunder Profile → /,
  /^Retirement → /,
  /^Estate → /,
  /^Enter the part of the premiums taken before tax in “Expenses while you work”/,
  /^(Probability|Retirement Details|Tax Assumptions|Settings|Snapshot|Stress Test|Cash Flows|Health Care|Analysis|Balance Sheet) (shows?|says?|lists?|has|counts?) /,
  /^Net worth on Balance Sheet counts it\.$/,
  /^Ask a B9 session to update them\.$/,
  /^This row changes nothing in your answer\.$/,
  // A column this page does not draw.
  /^“Income tax” includes the tax on it\.$/,
  /^This card has one question for you\.$/,
  // A card still entered for two, on a plan for the one left: what its Save does, and what to type.
  /^When you save this card, /,
  /^Enter (the part that was yours|what you give now)\.$/,
  /^Choose the cover you have now\.$/,
]

/** Sentences that hold a fact and a press: the fact, without the press. */
const PLAIN: readonly (readonly [RegExp, string])[] = [
  [/B9 counts it twice until you delete it here\./g, 'B9 counts it twice.'],
  [/B9 then counts it twice until you delete it here\./g, 'B9 then counts it twice.'],
  [/, open it and say so\. B9 then counts its money once\./g, ', B9 counts its money twice.'],
  [/ Once your expenses or purchases include (it|them), choose Yes on this card\./g, ''],
  [/ until you add (.+?), under Profile → Family\./g, ' until you add $1.'],
  [/ counts only as a purchase under Profile → Goals\./g, ' counts only as a purchase you add.'],
  [/To add them, enter your premiums on their own under “Expenses while you work”\./g, 'It counts them only if you enter your premiums on their own.'],
  [/^You entered this card for two people\.|(?<= )You entered this card for two people\./g, 'You entered this for two people.'],
  [/Health Care lists (?:more that|what else) B9 leaves out\./g, 'B9 leaves out other costs too.'],
  [/, so the Summary also shows it under Deposits\./g, '.'],
  // Two columns this page does not draw: its two totals hold the same fact.
  [/So One-time money shows only what is left of the sale, and Loan payments leaves that part out\./g, 'Both totals leave that part out.'],
  [/ is B9’s starting figure, and you can change it in Retirement expenses\./g, ' is B9’s starting figure.'],
  [/If the box names your state, B9 counts/g, 'If this names your state, B9 counts'],
]

/** A text's sentences. A sentence starts with a capital, a figure in dollars or an opening quote, so "U.S. stocks" and
 *  "3.8% federal" never split one. */
const sentencesOf = (text: string): readonly string[] => text.split(/(?<=[.?!]”?) (?=[A-Z“$])/)

/** The text as paper carries it, or null where nothing of it is left. */
export function paperWords(text: string): string | null {
  if (NOT_ON_PAPER.some((re) => re.test(text))) return null
  const plain = PLAIN.reduce((t, [re, to]) => t.replace(re, to), text)
  const kept = sentencesOf(plain).filter((s) => !POINTS.some((re) => re.test(s)))
  return kept.length === 0 ? null : kept.join(' ')
}

/** Every text that has a paper form, in order, each once. */
export const paperLines = (texts: readonly (string | null | undefined)[]): readonly string[] => [
  ...new Set(texts.flatMap((t) => (t == null || t === '' ? [] : (paperWords(t) ?? [])))),
]
