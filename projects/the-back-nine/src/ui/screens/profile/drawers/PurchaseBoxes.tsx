/**
 * src/ui/screens/profile/drawers/PurchaseBoxes.tsx: the boxes of one purchase, split from its drawer so the what-if tray's
 * own purchase form asks the same questions through the same rule (`buildPurchase`), never a second set.
 */
import type { LineChange } from '@intake/budgetForm'
import { snapPercentToShown } from '@intake/moneyFormat'
import { ChoiceGroup, DrawerFields, MoneyInput, PercentInput, TextInput, WholeInput } from '../../../kit'
import { copy } from '../../../copy'
import { Fact } from './Fact'
import type { PurchaseField, PurchaseForm } from './purchaseFields'
import type { DrawerEdit } from './useDrawerBuffer'

const CHANGE_ITEMS = [
  { value: 'prices', label: copy.budgetChangePrices },
  { value: 'same', label: copy.budgetChangeSame },
  { value: 'rate', label: copy.budgetChangeRate },
] as const satisfies readonly { value: LineChange; label: string }[]

export function PurchaseBoxes({
  edit,
  readOnly,
  fromPlanStart = false,
}: {
  readonly edit: DrawerEdit<PurchaseForm, PurchaseField>
  readonly readOnly: boolean
  /** A repeat may not begin before the plan (a what-if's purchase, `buildPurchase`), so its help never says it can. */
  readonly fromPlanStart?: boolean
}) {
  const { form, check, set } = edit
  const err = (k: PurchaseField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const repeats = form.everyYears !== undefined
  return (
    <DrawerFields>
      <Fact stamp="purchase.name">
        <TextInput
          label={copy.purchaseNameLabel}
          description={copy.purchaseNameHelp}
          value={form.name}
          maxLength={80}
          readOnly={readOnly}
          {...err('name')}
          onCommit={(name) => set('name', { name })}
        />
      </Fact>
      <Fact stamp="purchase.amount">
        <MoneyInput
          label={copy.purchaseAmountLabel}
          description={repeats ? copy.purchaseAmountHelpRepeat : copy.purchaseAmountHelp}
          value={form.amount}
          invalidMessage={copy.profileInvalidMoney}
          readOnly={readOnly}
          {...err('amount')}
          onCommit={(amount) => set('amount', { amount })}
        />
      </Fact>
      <Fact stamp="purchase.year">
        <WholeInput
          label={repeats ? copy.purchaseYearLabelRepeat : copy.purchaseYearLabel}
          description={repeats && !fromPlanStart ? copy.purchaseYearHelpRepeat : copy.purchaseYearHelp}
          value={form.year}
          invalidMessage={copy.profileInvalidYear}
          readOnly={readOnly}
          {...err('year')}
          onCommit={(year) => set('year', { year })}
        />
      </Fact>
      <Fact stamp="purchase.everyYears">
        <WholeInput
          label={copy.budgetRepeatLabel}
          suffix={form.everyYears === 1 ? copy.purchaseRepeatUnitOne : copy.budgetRepeatUnit}
          description={copy.purchaseRepeatBlankHelp}
          value={form.everyYears}
          invalidMessage={copy.errPurchaseRepeat}
          readOnly={readOnly}
          {...err('everyYears')}
          onCommit={(everyYears) => set('everyYears', { everyYears })}
        />
      </Fact>
      {repeats ? (
        <Fact stamp="purchase.throughYear">
          <WholeInput
            label={copy.purchaseThroughLabel}
            description={copy.purchaseThroughBlankHelp}
            value={form.throughYear}
            invalidMessage={copy.profileInvalidYear}
            readOnly={readOnly}
            {...err('throughYear')}
            onCommit={(throughYear) => set('throughYear', { throughYear })}
          />
        </Fact>
      ) : null}
      <Fact stamp="purchase.growthRate">
        <div className="flex min-w-0 flex-col gap-3">
          <ChoiceGroup<LineChange>
            legend={copy.budgetChangeLegend}
            name="purchase-change"
            items={CHANGE_ITEMS}
            value={form.change}
            vertical
            disabled={readOnly}
            onValueChange={(change) => set('growthRate', { change })}
          />
          {form.change === 'rate' ? (
            <PercentInput
              label={copy.budgetRateLabel}
              value={form.rate}
              invalidMessage={copy.profileInvalidPercent}
              readOnly={readOnly}
              {...err('growthRate')}
              // Kept at the grain the box shows, so the rule judges the figure on screen (the budget line's way).
              onCommit={(rate) => set('growthRate', { rate: rate === undefined ? undefined : snapPercentToShown(rate) })}
            />
          ) : null}
        </div>
      </Fact>
    </DrawerFields>
  )
}
