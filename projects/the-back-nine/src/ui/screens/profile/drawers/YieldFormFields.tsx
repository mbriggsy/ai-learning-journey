/**
 * src/ui/screens/profile/drawers/YieldFormFields.tsx: a brokerage account's 1099 figures inside the account drawer (the
 * yearly yield build's U5; R14, KTD5, AE7). The dollar sentence first (what the account would pay in a year at today's
 * balance, `accountYieldSentence`), then the optional form: its heading naming the forms' tax year, the help line, the tax
 * year (a choice of the two before the year the balances are entered, the newer first) and the seven boxes, each the
 * kit's `MoneyInput` (a refused entry keeps its words and stops Save in the drawer frame, insight 180). The all-or-nothing
 * rule and its refusals are `accountFields.ts`'s (`readYieldForm`); this file only draws.
 *
 * The help line is read with every box (`describedByIds`), and the heading, where a readout's link puts focus, is described
 * by the dollar sentence above it. Box 1b carries a standing hint that it is already part of 1a (the U6 fix round, M44),
 * and the December balance box says where it comes from and what it is for (M13).
 *
 * FOLDED (`folded`, his sit-down's note 41): until asked for, the section is the dollar sentence and one button. Pressing it
 * draws the form and never folds it again; the heading comes to the top of the drawer and takes focus, as it does from a
 * readout's link.
 *
 * THE GRID (M42, M43): the tax year takes a row of its own, so box 1a and box 1b sit side by side (the swap's refusal under
 * 1b sits beside the box it names); every box is row-aligned (`DrawerFields`' and the kit box's `rowAligned`: three
 * subgrid rows each), so two boxes in a row sit level when one label wraps and when one carries a refusal.
 *
 * A BANK ACCOUNT shows two of the seven (`short`, his sit-down's note 29): the interest and the December balance, a help line
 * of its own, and one button that brings back the rest and never folds them again. Focus goes to the first box it brings.
 *
 * Each field carries its `yieldForm.*` stamp for the fact registry's walk. The section is drawn only on a kind that
 * carries a form (`takesYieldForm`, the caller's check), so its stamps leave with the kind, as the saved form does.
 */
import { useEffect, useId, useState, type RefObject } from 'react'
import { Button, DrawerFields, MoneyInput, Select } from '../../../kit'
import { copy, slots } from '../../../copy'
import { BANK_YIELD_BOXES, YIELD_BOXES, yieldBoxLabel, yieldField, type YieldBox, type YieldFormDraft, type YieldFormField } from './accountFields'
import { Fact } from './Fact'

/** The boxes that carry a help line of their own, by the form's tax year. */
const BOX_HELP: Readonly<Partial<Record<YieldBox, (taxYear: number) => string>>> = {
  qualifiedDividends: () => copy.yieldFormQualifiedHelp,
  decemberBalance: (taxYear) => slots.yieldFormBalanceHelp(taxYear),
}

export function YieldFormFields({
  yieldForm,
  taxYears,
  sentence,
  short,
  folded,
  onUnfold,
  onShowAll,
  readOnly,
  errorOf,
  onTaxYear,
  onBox,
  headingRef,
}: {
  readonly yieldForm: YieldFormDraft
  /** The two offered tax years, the newer first. */
  readonly taxYears: readonly number[]
  /** The dollar sentence, or null where there is nothing honest to say yet. */
  readonly sentence: string | null
  /** A bank account's two boxes in place of the seven. */
  readonly short: boolean
  /** The form waits behind one button. */
  readonly folded: boolean
  /** Show the form from now on. */
  readonly onUnfold: () => void
  /** Show the full form from now on. */
  readonly onShowAll: () => void
  readonly readOnly: boolean
  /** A field's refusal from the last Save. */
  readonly errorOf: (field: YieldFormField) => string | undefined
  readonly onTaxYear: (year: number) => void
  readonly onBox: (box: YieldBox, value: number | undefined) => void
  /** The heading, where focus lands when the drawer was opened at the form. */
  readonly headingRef: RefObject<HTMLHeadingElement | null>
}) {
  const headingId = useId()
  const helpId = useId()
  const sentenceId = useId()
  const firstBoxId = useId()
  const [focusFirst, setFocusFirst] = useState(false)
  useEffect(() => {
    if (!focusFirst) return
    setFocusFirst(false)
    document.getElementById(firstBoxId)?.focus()
  }, [focusFirst, firstBoxId])
  const [focusHeading, setFocusHeading] = useState(false)
  useEffect(() => {
    if (!focusHeading || folded) return
    setFocusHeading(false)
    const heading = headingRef.current
    heading?.focus({ preventScroll: true })
    // To the top of the drawer, or the boxes he asked for open below the fold.
    if (typeof heading?.scrollIntoView === 'function') heading.scrollIntoView({ block: 'start' })
  }, [focusHeading, folded, headingRef])
  const year = yieldForm.taxYear
  // A saved form from a year the two offered no longer hold (the balances re-entered since) keeps its year on offer, so
  // the choice shows what was saved; picking another moves it.
  const years = taxYears.includes(year) ? taxYears : [...taxYears, year]
  const helpOf = (box: YieldBox) => (short && box === 'decemberBalance' ? slots.yieldFormBankBalanceHelp(year) : BOX_HELP[box]?.(year))
  const err = (field: YieldFormField) => {
    const e = errorOf(field)
    return e !== undefined ? { error: e } : {}
  }
  return (
    <section {...(folded ? {} : { 'aria-labelledby': headingId })} className="flex flex-col gap-4 border-t border-stone-300 pt-6" data-profile-section="yield-form">
      {sentence !== null ? (
        <p id={sentenceId} className="text-body text-stone-900 tabular-nums" data-account-yield-sentence="">
          {sentence}
        </p>
      ) : null}
      {folded ? (
        <div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-yield-unfold=""
            {...(sentence !== null ? { 'aria-describedby': sentenceId } : {})}
            onClick={() => {
              onUnfold()
              setFocusHeading(true)
            }}
          >
            {copy.yieldFormOpen}
          </Button>
        </div>
      ) : (
        <>
      {/* Focus lands here from a readout's "Add them": the heading carries the dollar sentence above it as its description,
          so a screen reader hears what the account pays before the boxes. */}
      <h3
        ref={headingRef}
        id={headingId}
        tabIndex={-1}
        {...(sentence !== null ? { 'aria-describedby': sentenceId } : {})}
        className="text-body font-semibold text-stone-900"
        data-yield-form-heading=""
      >
        {slots.yieldFormHeading(year)}
      </h3>
      <p id={helpId} className="text-label text-stone-600">
        {short ? copy.yieldFormBankHelp : copy.yieldFormHelp}
      </p>
      <DrawerFields rowAligned>
        <Fact stamp="yieldForm.taxYear">
          {/* A row of its own, so box 1a and box 1b share the next one (M42); the bottom space the row-aligned grid leaves to
              each field's own third row; the choice keeps one column's width, the row's other half left empty. */}
          <div className="pb-6 wide:col-span-2 wide:grid wide:grid-cols-2 wide:gap-x-6">
            <Select<string>
              label={copy.yieldFormTaxYearLabel}
              items={years.map((y) => ({ value: String(y), label: String(y) }))}
              value={String(year)}
              disabled={readOnly}
              {...err(yieldField('taxYear'))}
              onValueChange={(v) => onTaxYear(Number(v))}
            />
          </div>
        </Fact>
        {(short ? BANK_YIELD_BOXES : YIELD_BOXES).map((box) => (
          <Fact key={box} stamp={`yieldForm.${box}`}>
            <MoneyInput
              {...(box === YIELD_BOXES[0] ? { id: firstBoxId } : {})}
              label={yieldBoxLabel(box, year)}
              value={yieldForm.boxes[box]}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              describedByIds={helpId}
              rowAligned
              {...(helpOf(box) !== undefined ? { description: helpOf(box)! } : {})}
              {...err(yieldField(box))}
              onCommit={(v) => onBox(box, v)}
            />
          </Fact>
        ))}
      </DrawerFields>
      {short ? (
        <div>
          <Button
            variant="neutral"
            size="sm"
            data-yield-show-all=""
            onClick={() => {
              onShowAll()
              setFocusFirst(true)
            }}
          >
            {copy.yieldFormShowAll}
          </Button>
        </div>
      ) : null}
        </>
      )}
    </section>
  )
}
