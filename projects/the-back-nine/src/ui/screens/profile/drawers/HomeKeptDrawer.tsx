/**
 * src/ui/screens/profile/drawers/HomeKeptDrawer.tsx: what a home the plan does not sell is worth (net worth over time,
 * 2026-12-24), opened from Net Worth's Home row or Add account's Home. One box. A home with a sale in the plan is never asked
 * here: the sale already holds its worth, so no home counts twice. The figure is display only: no run reads it. Its day moves
 * only with the figure, as an account's balance does.
 */
import { useState } from 'react'
import { holdsHomeFigure } from '@intake/netWorth'
import { DrawerFields, MoneyInput } from '../../../kit'
import { copy } from '../../../copy'
import { currentEpochDay } from '../../../scenarioFromDraft'
import { ProfileIcon } from '../profileIcons'
import { buildHomeKept, deleteHomeKept, type HomeKeptField, type HomeKeptForm } from './homeKeptFields'
import { commitEdit, saveEdit } from './drawerSave'
import type { DrawerBodyProps } from './drawerProps'
import { Fact } from './Fact'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

/** No rule in `validateDraft` reads this figure. */
const NO_RULE_FIELD = () => null

export function HomeKeptDrawer({ model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps) {
  const [opened] = useState(() => model.getSnapshot().draft)
  const [today] = useState(() => currentEpochDay())
  const [seed] = useState<HomeKeptForm>(() => ({ worthReal: opened.homeKept?.worthReal }))
  const edit = useDrawerEdit<HomeKeptForm, HomeKeptField>(seed, open)
  const { form, check, set } = edit
  const { homeKept: _kept, ...others } = opened
  return (
    <ProfileDrawer
      open={open}
      title={copy.homeKeptTitle}
      icon={<ProfileIcon icon="home" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const res = saveEdit(model, (d) => buildHomeKept(d, edit.read(), today), NO_RULE_FIELD)
        if (!res.saved) {
          edit.setCheck(res.check)
          return false
        }
        onClose('home-kept')
        return false
      }}
      {...(opened.homeKept === undefined || readOnly
        ? {}
        : {
            onDelete: () => {
              const before = model.getSnapshot().draft
              commitEdit(model, before, deleteHomeKept(before))
              onClose(null, { deleted: true })
            },
          })}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      {holdsHomeFigure(others) ? (
        <p className="text-body text-stone-900" data-home-kept-sale="">
          {copy.homeKeptSaleHeld}
        </p>
      ) : null}
      <DrawerFields>
        <Fact stamp="homeKept">
          <MoneyInput
            label={copy.homeKeptLabel}
            description={copy.homeKeptHelp}
            value={form.worthReal}
            invalidMessage={copy.profileInvalidMoney}
            readOnly={readOnly}
            {...(check.fields.worthReal !== undefined ? { error: check.fields.worthReal } : {})}
            onCommit={(worthReal) => set('worthReal', { worthReal })}
          />
        </Fact>
      </DrawerFields>
      {[copy.homeKeptLoan, copy.homeKeptOdds, copy.homeKeptPrices, ...(holdsHomeFigure(others) ? [] : [copy.homeKeptSale])].map((line) => (
        <p key={line} className="text-body text-stone-900">
          {line}
        </p>
      ))}
    </ProfileDrawer>
  )
}
