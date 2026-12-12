/**
 * src/ui/screens/profile/drawers/SpendStyleSection.tsx: the Living expenses drawer's spending style (map gap 9, the
 * reacting-spending plan's U6; R4, R8, R9, R17; RightCapital's Retirement Expense strategy select and its Models form,
 * read from `docs/research/rightcapital-spending-strategies.md`, never its words).
 *
 * A choice of three, every one on screen (the kit's ChoiceGroup): keeps pace with inflation (the plan with no style, R3),
 * Guardrails, Floor and Ceiling. The chosen rule's settings follow as one fieldset whose legend is the rule's sentence,
 * each box labelled with its whole clause (RightCapital's form is two sentences with boxes in them; here the cut's and
 * the raise's clauses each sit in their own group). Fields a choice reveals follow the drawer's own reveal: the style's
 * settings appear under the choice with focus left on it (the approach choice's), and the household's own starting rate
 * moves focus into its box (a line's "Goes up by"), whose refusal waits for a Save. Nothing animates (no new motion).
 *
 * The hold question (R8, KTD13, KTD14) shows only on a plan with no budget, once a style is picked, in the spending
 * figure's own period. Every refusal is the drawer's (`expensesFields.ts`' `styleRecordFrom` and its hold checks), shown
 * by its field.
 */
import { useEffect, useId, useState } from 'react'
import { isDateRoute } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import type { ScenarioDraft } from '@store/memoryModel'
import { Checkbox, ChoiceGroup, DrawerFields, MoneyInput, PercentInput, WholeInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import { Fact } from './Fact'
import { holdAsked, stagedAge, stagedShare, type GuardrailsEdit, type LivingField, type LivingForm, type StyleChoice } from './expensesFields'

const STYLE_ITEMS = [
  { value: 'none', label: copy.spendStyleNone },
  { value: 'guardrails', label: copy.spendStyleGuardrails },
  { value: 'floor-and-ceiling', label: copy.spendStyleFloorCeiling },
] as const satisfies readonly { value: StyleChoice; label: string }[]

/** A staged figure as its box shows it: NaN (a blank box) is no figure. */
const shown = (v: number): number | undefined => (Number.isFinite(v) ? v : undefined)

export interface SpendStyleSectionProps {
  readonly draft: ScenarioDraft
  readonly form: LivingForm
  readonly fields: Partial<Record<LivingField, string>>
  readonly readOnly: boolean
  readonly set: (field: LivingField, p: Partial<LivingForm>) => void
  /** This year's own share of savings drawn, a fraction, for a household already retired (`DrawerBodyProps.startRateNow`). */
  readonly startRateNow?: number
}

export function SpendStyleSection({ draft, form, fields, readOnly, set, startRateNow }: SpendStyleSectionProps) {
  const budget = form.approach === 'budget'
  const essentials = budget ? copy.spendStyleEssentialsBudget : copy.spendStyleEssentialsHold
  const period = form.period === 'month' ? 'month' : 'year'
  const medical = draft.health.oopMedicalAnnual
  return (
    <Fact stamp="spendingStyle">
      <section className="flex flex-col gap-6 border-t border-stone-300 pt-6" data-spend-style="">
        <ChoiceGroup<StyleChoice>
          legend={copy.spendStyleLegend}
          description={copy.spendStyleHelp}
          name="living-style"
          items={STYLE_ITEMS}
          value={form.style}
          vertical
          disabled={readOnly}
          onValueChange={(style) => set('style', { style })}
        />
        {form.style === 'guardrails' ? (
          <GuardrailsFields draft={draft} form={form} fields={fields} readOnly={readOnly} set={set} essentials={essentials} {...(startRateNow !== undefined ? { startRateNow } : {})} />
        ) : form.style === 'floor-and-ceiling' ? (
          <fieldset className="flex min-w-0 flex-col gap-4" data-spend-style-settings="floor-and-ceiling">
            <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleFloorCeilingLegend}</legend>
            <p className="text-label text-stone-600">
              {copy.spendStyleFloorCeilingHelp} {essentials}
            </p>
            <DrawerFields rowAligned>
              <PercentInput
                rowAligned
                label={copy.spendStyleLowerLabel}
                value={shown(form.floorCeiling.lowerShare)}
                invalidMessage={copy.profileInvalidPercent}
                readOnly={readOnly}
                {...(fields.lowerShare !== undefined ? { error: fields.lowerShare } : {})}
                onCommit={(v) => set('lowerShare', { floorCeiling: { ...form.floorCeiling, lowerShare: stagedShare(v) } })}
              />
              <PercentInput
                rowAligned
                label={copy.spendStyleUpperLabel}
                value={shown(form.floorCeiling.upperShare)}
                invalidMessage={copy.profileInvalidPercent}
                readOnly={readOnly}
                {...(fields.upperShare !== undefined ? { error: fields.upperShare } : {})}
                onCommit={(v) => set('upperShare', { floorCeiling: { ...form.floorCeiling, upperShare: stagedShare(v) } })}
              />
            </DrawerFields>
          </fieldset>
        ) : null}
        {holdAsked(form) ? (
          <Fact stamp="holdFigureReal">
            <div data-spend-style-hold="">
              <MoneyInput
                label={slots.spendStyleHoldLabel(period)}
                description={slots.spendStyleHoldHelp(
                  medical === undefined ? null : formatMoney(medical),
                  medical === undefined || period !== 'month' ? null : formatMoney(medical / 12),
                )}
                value={form.hold}
                invalidMessage={copy.profileInvalidMoney}
                readOnly={readOnly}
                {...(fields.hold !== undefined ? { error: fields.hold } : {})}
                onCommit={(hold) => set('hold', { hold })}
              />
            </div>
          </Fact>
        ) : null}
      </section>
    </Fact>
  )
}

function GuardrailsFields({
  draft,
  form,
  fields,
  readOnly,
  set,
  essentials,
  startRateNow,
}: Omit<SpendStyleSectionProps, 'startRateNow'> & { readonly essentials: string; readonly startRateNow?: number }) {
  const g = form.guardrails
  const put = (field: LivingField, p: Partial<GuardrailsEdit>) => set(field, { guardrails: { ...g, ...p } })
  const first = tablePerson(draft, 0, 0, 0)
  const second = tablePerson(draft, 1, 0, 0)
  const ageNow = draft.people[0]?.currentAge
  /** The age clause's read-back where the first person is already at or past the age (R5g; the plan's U6). */
  const pastLine = (age: number): { description: string } | Record<string, never> =>
    ageNow !== undefined && Number.isFinite(age) && ageNow >= age
      ? { description: slots.spendStyleAgePast(first.label, first.you, ageNow, second.mid, second.possessive) }
      : {}
  const typedId = useId()
  const levelLineId = useId()
  const [focusTyped, setFocusTyped] = useState(false)
  useEffect(() => {
    if (!focusTyped) return
    setFocusTyped(false)
    document.getElementById(typedId)?.focus()
  }, [focusTyped, typedId])
  // For a household already retired the rule starts this year, so its first choice quotes this year's own share (the
  // plan's U6); on the date route it starts in each future's first year with no one working.
  const workedOut = !isDateRoute(draft) ? slots.spendStyleStartThisYear(startRateNow === undefined ? null : (startRateNow * 100).toFixed(1)) : copy.spendStyleStartWorkedOut
  return (
    <fieldset className="flex min-w-0 flex-col gap-6" data-spend-style-settings="guardrails">
      <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleGuardrailsLegend}</legend>
      <p className="text-label text-stone-600">
        {copy.spendStyleGuardrailsHelp} {essentials} {slots.spendStyleAgesWhose(first.pronoun, second.mid, second.possessive)}
      </p>
      <div className="grid grid-cols-1 gap-x-6 gap-y-6 wide:grid-cols-2">
        <fieldset className="flex min-w-0 flex-col gap-4" data-spend-style-group="cut">
          <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleCutLegend}</legend>
          <WholeInput
            label={slots.spendStyleCutAgeLabel(first.label, first.you)}
            value={shown(g.cutBeforeAge)}
            invalidMessage={copy.profileInvalidAge}
            readOnly={readOnly}
            {...pastLine(g.cutBeforeAge)}
            {...(fields.cutBeforeAge !== undefined ? { error: fields.cutBeforeAge } : {})}
            onCommit={(v) => put('cutBeforeAge', { cutBeforeAge: stagedAge(v) })}
          />
          <PercentInput
            label={copy.spendStyleCutTriggerLabel}
            value={shown(g.cutTriggerShare)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.cutTriggerShare !== undefined ? { error: fields.cutTriggerShare } : {})}
            onCommit={(v) => put('cutTriggerShare', { cutTriggerShare: stagedShare(v) })}
          />
          <PercentInput
            label={copy.spendStyleCutSizeLabel}
            value={shown(g.cutSize)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.cutSize !== undefined ? { error: fields.cutSize } : {})}
            onCommit={(v) => put('cutSize', { cutSize: stagedShare(v) })}
          />
        </fieldset>
        <fieldset className="flex min-w-0 flex-col gap-4" data-spend-style-group="raise">
          <legend className="mb-2 text-body font-medium text-stone-900">{copy.spendStyleRaiseLegend}</legend>
          <WholeInput
            label={slots.spendStyleRaiseAgeLabel(first.label, first.you)}
            value={shown(g.raiseBeforeAge)}
            invalidMessage={copy.profileInvalidAge}
            readOnly={readOnly}
            {...pastLine(g.raiseBeforeAge)}
            {...(fields.raiseBeforeAge !== undefined ? { error: fields.raiseBeforeAge } : {})}
            onCommit={(v) => put('raiseBeforeAge', { raiseBeforeAge: stagedAge(v) })}
          />
          <PercentInput
            label={copy.spendStyleRaiseTriggerLabel}
            describedByIds={levelLineId}
            value={shown(g.raiseTriggerShare)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.raiseTriggerShare !== undefined ? { error: fields.raiseTriggerShare } : {})}
            onCommit={(v) => put('raiseTriggerShare', { raiseTriggerShare: stagedShare(v) })}
          />
          <PercentInput
            label={copy.spendStyleRaiseSizeLabel}
            value={shown(g.raiseSize)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.raiseSize !== undefined ? { error: fields.raiseSize } : {})}
            onCommit={(v) => put('raiseSize', { raiseSize: stagedShare(v) })}
          />
        </fieldset>
      </div>
      {/* The raise's second test (RightCapital's level line) under both groups, read with the raise's trigger box: under
          that box alone it would push the raise's size below the cut's, and the two groups' boxes would no longer sit
          level. */}
      <p id={levelLineId} className="-mt-2 text-label text-stone-600">
        {copy.spendStyleRaiseTriggerHelp}
      </p>
      <div className="flex flex-col gap-1">
        <Checkbox
          label={copy.spendStyleSkipLabel}
          checked={g.skipInflationAfterLoss}
          disabled={readOnly}
          onCheckedChange={(skipInflationAfterLoss) => put('style', { skipInflationAfterLoss })}
          className="items-start"
        />
        <p className="pl-7.5 text-label text-stone-600">{copy.spendStyleSkipHelp}</p>
      </div>
      <div className="flex flex-col gap-3">
        <ChoiceGroup<GuardrailsEdit['start']>
          legend={copy.spendStyleStartLegend}
          name="guardrails-start"
          items={[
            { value: 'calculated', label: workedOut },
            { value: 'typed', label: copy.spendStyleStartOwn },
          ]}
          value={g.start}
          vertical
          disabled={readOnly}
          onValueChange={(start) => {
            if (start === g.start) return
            put('typedRate', { start })
            if (start === 'typed') setFocusTyped(true)
          }}
        />
        {g.start === 'typed' ? (
          <PercentInput
            id={typedId}
            label={copy.spendStyleStartOwnLabel}
            description={copy.spendStyleStartOwnHelp}
            value={shown(g.typedRate)}
            invalidMessage={copy.profileInvalidPercent}
            readOnly={readOnly}
            {...(fields.typedRate !== undefined ? { error: fields.typedRate } : {})}
            onCommit={(v) => put('typedRate', { typedRate: stagedShare(v) })}
          />
        ) : null}
      </div>
    </fieldset>
  )
}
