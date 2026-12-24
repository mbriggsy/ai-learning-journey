/**
 * src/ui/screens/profile/drawers/PurchaseDrawer.tsx: one purchase's drawer (the spending-by-year build), opened from its
 * card on Goals, its Blueprint tile, or Goals' Add menu, in Profile and in the first-run stepper. A name, what it costs
 * today, the calendar year, and an optional repeat with a last year and a yearly change of its own.
 */
import { useState } from 'react'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { copy } from '../../../copy'
import { speaksToOne } from '../forOne'
import { ProfileIcon } from '../profileIcons'
import { commitEdit, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { ProfileDrawer } from './ProfileDrawer'
import { PurchaseBoxes } from './PurchaseBoxes'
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

export function PurchaseDrawer({ at, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps & { readonly at: { readonly id: string } | 'new' }) {
  const [opened] = useState(() => model.getSnapshot().draft)
  const stored = at === 'new' ? undefined : storedPurchase(opened, at.id)
  // A new purchase's id, minted once per open (never one the plan holds or a kept what-if names).
  const [id] = useState(() => stored?.id ?? freshStableId(idsInUse(opened)))
  const [seed] = useState<PurchaseForm>(() => purchaseFormFrom(stored))
  const edit = useDrawerEdit<PurchaseForm, PurchaseField>(seed, open)
  const readBacks = purchaseReadBacks(opened, purchaseCandidate(edit.form, id))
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
      errors={edit.check.elsewhere}
    >
      <PurchaseBoxes edit={edit} readOnly={readOnly} />
      {readBacks.map((line) => (
        <p key={line} className="text-body text-stone-900 tabular-nums" data-purchase-readback="">
          {line}
        </p>
      ))}
      <p className="text-body text-stone-900">{copy.purchaseBorrow}</p>
      <p className="border-l-2 border-stone-900 pl-3 text-body text-stone-900">{copy.purchaseNoDoubleCount}</p>
      <p className="text-label text-stone-600">
        {copy.purchaseCash} {speaksToOne(opened) ? copy.purchaseKeptOne : copy.purchaseKept}
      </p>
    </ProfileDrawer>
  )
}
