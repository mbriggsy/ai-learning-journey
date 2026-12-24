/**
 * src/ui/screens/profile/drawers/PurchaseDrawer.tsx: one purchase's drawer (the spending-by-year build), opened from its
 * card on Goals, its Blueprint tile, or Goals' Add menu, in Profile and in the first-run stepper. A name, what it costs
 * today, the calendar year, and an optional repeat with a last year and a yearly change of its own.
 */
import { useState } from 'react'
import type { LineChange } from '@intake/budgetForm'
import { snapPercentToShown } from '@intake/moneyFormat'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { ChoiceGroup, DrawerFields, MoneyInput, PercentInput, TextInput, WholeInput } from '../../../kit'
import { copy } from '../../../copy'
import { ProfileIcon } from '../profileIcons'
import { commitEdit, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { ProfileDrawer } from './ProfileDrawer'
import {
  buildPurchase,
  deletePurchase,
  purchaseCandidate,
  purchaseFormFrom,
  purchaseReadBacks,
  storedPurchase,
  type PurchaseField,
  type PurchaseForm,
} from './purchaseFields'
import { useDrawerEdit } from './useDrawerBuffer'

/** No rule in `validateDraft` reads a purchase's fields. */
const NO_RULE_FIELD = () => null

const CHANGE_ITEMS = [
  { value: 'prices', label: copy.budgetChangePrices },
  { value: 'same', label: copy.budgetChangeSame },
  { value: 'rate', label: copy.budgetChangeRate },
] as const satisfies readonly { value: LineChange; label: string }[]

export function PurchaseDrawer({ at, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps & { readonly at: { readonly id: string } | 'new' }) {
  const [opened] = useState(() => model.getSnapshot().draft)
  const stored = at === 'new' ? undefined : storedPurchase(opened, at.id)
  // A new purchase's id, minted once per open (never one the plan holds or a kept what-if names).
  const [id] = useState(() => stored?.id ?? freshStableId(idsInUse(opened)))
  const [seed] = useState<PurchaseForm>(() => purchaseFormFrom(stored))
  const edit = useDrawerEdit<PurchaseForm, PurchaseField>(seed, open)
  const { form, check, set } = edit
  const err = (k: PurchaseField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const repeats = form.everyYears !== undefined
  const readBacks = purchaseReadBacks(opened, purchaseCandidate(form, id))
  return (
    <ProfileDrawer
      open={open}
      title={stored !== undefined ? stored.name : copy.purchaseNewTitle}
      icon={<ProfileIcon icon="purchase" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildPurchase(d, storedPurchase(d, id), id, seed, edit.read()), NO_RULE_FIELD)
        if (!res.saved) {
          edit.setCheck(res.check)
          return false
        }
        onClose(`purchase-${id}`)
        return false
      }}
      {...(stored === undefined || readOnly
        ? {}
        : {
            onDelete: () => {
              const before = model.getSnapshot().draft
              commitEdit(model, before, deletePurchase(before, id))
              onClose(null, { deleted: true })
            },
          })}
      onClose={() => onClose(stored === undefined ? null : undefined)}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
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
            description={repeats ? copy.purchaseYearHelpRepeat : copy.purchaseYearHelp}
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
      {readBacks.map((line) => (
        <p key={line} className="text-body text-stone-900 tabular-nums" data-purchase-readback="">
          {line}
        </p>
      ))}
      <p className="border-l-2 border-stone-900 pl-3 text-body text-stone-900">{copy.purchaseNoDoubleCount}</p>
      <p className="text-label text-stone-600">
        {copy.purchaseCash} {copy.purchaseKept}
      </p>
    </ProfileDrawer>
  )
}
