/**
 * src/ui/screens/profile/drawers/YieldFormFields.tsx: a brokerage account's 1099 figures inside the account drawer (the
 * yearly yield build's U5; R14, KTD5, AE7). The dollar sentence first (what the account would pay in a year at today's
 * balance, `accountYieldSentence`), then the optional form: its heading naming the forms' tax year, the help line, the tax
 * year (a choice of the two before the year the balances are entered, the newer first) and the seven boxes, each the
 * kit's `MoneyInput` (a refused entry keeps its words and stops Save in the drawer frame, insight 180). The all-or-nothing
 * rule and its refusals are `accountFields.ts`'s (`readYieldForm`); this file only draws.
 *
 * The help line is read with every box (`describedByIds`), and the heading, where a readout's link puts focus, is described
 * by the dollar sentence above it.
 *
 * Each field carries its `yieldForm.*` stamp for the fact registry's walk. The section is drawn only on a kind that
 * carries a form (`takesYieldForm`, the caller's check), so its stamps leave with the kind, as the saved form does.
 */
import { useId, type Ref } from 'react'
import { DrawerFields, MoneyInput, Select } from '../../../kit'
import { copy, slots } from '../../../copy'
import { YIELD_BOXES, yieldBoxLabel, yieldField, type YieldBox, type YieldFormDraft, type YieldFormField } from './accountFields'
import { Fact } from './Fact'

export function YieldFormFields({
  yieldForm,
  taxYears,
  sentence,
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
  readonly readOnly: boolean
  /** A field's refusal from the last Save. */
  readonly errorOf: (field: YieldFormField) => string | undefined
  readonly onTaxYear: (year: number) => void
  readonly onBox: (box: YieldBox, value: number | undefined) => void
  /** The heading, where focus lands when the drawer was opened at the form. */
  readonly headingRef: Ref<HTMLHeadingElement>
}) {
  const headingId = useId()
  const helpId = useId()
  const sentenceId = useId()
  const year = yieldForm.taxYear
  // A saved form from a year the two offered no longer hold (the balances re-entered since) keeps its year on offer, so
  // the choice shows what was saved; picking another moves it.
  const years = taxYears.includes(year) ? taxYears : [...taxYears, year]
  const err = (field: YieldFormField) => {
    const e = errorOf(field)
    return e !== undefined ? { error: e } : {}
  }
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 border-t border-stone-300 pt-6" data-profile-section="yield-form">
      {sentence !== null ? (
        <p id={sentenceId} className="text-body text-stone-900 tabular-nums" data-account-yield-sentence="">
          {sentence}
        </p>
      ) : null}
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
        {copy.yieldFormHelp}
      </p>
      <DrawerFields>
        <Fact stamp="yieldForm.taxYear">
          <Select<string>
            label={copy.yieldFormTaxYearLabel}
            items={years.map((y) => ({ value: String(y), label: String(y) }))}
            value={String(year)}
            disabled={readOnly}
            {...err(yieldField('taxYear'))}
            onValueChange={(v) => onTaxYear(Number(v))}
          />
        </Fact>
        {YIELD_BOXES.map((box) => (
          <Fact key={box} stamp={`yieldForm.${box}`}>
            <MoneyInput
              label={yieldBoxLabel(box, year)}
              value={yieldForm.boxes[box]}
              invalidMessage={copy.profileInvalidMoney}
              readOnly={readOnly}
              describedByIds={helpId}
              {...err(yieldField(box))}
              onCommit={(v) => onBox(box, v)}
            />
          </Fact>
        ))}
      </DrawerFields>
    </section>
  )
}
