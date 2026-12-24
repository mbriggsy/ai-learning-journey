/**
 * src/ui/screens/profile/drawers/PastMonthDrawer.tsx: what one calendar month cost, one box a line, in the same order every
 * month (Dashboard → Past Spending). Draws `pastMonthFields.ts` and decides nothing.
 *
 * ORDER: what to leave out, the boxes, "Add a line", then the check that says the month is whole, last, since he can only
 * say so once the boxes are done. Hide and Delete sit under his own lines alone and wait for Save, as every box does.
 *
 * NO RUN: the Save is `model.update` alone (`pastMonthFields.ts`'s header).
 */
import { useLayoutEffect, useRef, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { PAST_NAME_MAX } from '@shared/nameBounds'
import { Button, Checkbox, DrawerFields, MoneyInput, TextInput } from '../../../kit'
import { copy, slots } from '../../../copy'
import { currentEpochDay } from '../../../scenarioFromDraft'
import { pastMonthWords } from '../../dashboard/pastSpendingView'
import { ProfileIcon } from '../profileIcons'
import type { DrawerBodyProps } from './drawerProps'
import { HelpList } from './HelpList'
import { buildMonth, canFinish, FINISH_FIELD, monthBoxes, monthFormFrom, monthLeaveOut, nameField, withAdded, withFigure, withFinished, withoutBox, type MonthForm } from './pastMonthFields'
import { ProfileDrawer } from './ProfileDrawer'
import { useDrawerEdit } from './useDrawerBuffer'

export function PastMonthDrawer({ month, model, open, readOnly, leaveAsk, onClose, onClosed, finalFocus }: DrawerBodyProps & { readonly month: string }) {
  const [opened] = useState(() => model.getSnapshot().draft)
  const [today] = useState(() => currentEpochDay())
  const [boxes] = useState(() => monthBoxes(opened, month))
  const [seed] = useState(() => monthFormFrom(opened, month))
  const [leaveOut] = useState(() => monthLeaveOut(opened))
  const edit = useDrawerEdit<MonthForm, string>(seed, open)
  const { form, check, set } = edit
  const title = pastMonthWords(month)
  const root = useRef<HTMLDivElement>(null)
  // Focus follows Add into the new name, and a Delete onto Add, never to the page.
  const [focusAt, setFocusAt] = useState<string | null>(null)
  useLayoutEffect(() => {
    if (focusAt === null) return
    setFocusAt(null)
    root.current?.querySelector<HTMLElement>(focusAt === 'add' ? '[data-past-add]' : `[data-past-new="${focusAt}"] input`)?.focus()
  }, [focusAt])

  /** Every change to a figure answers the month's own refusal too. */
  const change = (field: string, next: Partial<MonthForm>) => {
    set(field, next)
    set(FINISH_FIELD, {})
  }
  const amount = (key: string, label: string, last: string | null) => (
    <MoneyInput
      label={label}
      {...(last !== null ? { description: last } : {})}
      value={form.figures[key]}
      invalidMessage={copy.profileInvalidMoney}
      readOnly={readOnly}
      {...(check.fields[key] !== undefined ? { error: check.fields[key] } : {})}
      onCommit={(value) => change(key, withFigure(edit.read(), key, value))}
    />
  )
  const drop = (key: string) => {
    change(key, withoutBox(edit.read(), key))
    setFocusAt('add')
  }

  return (
    <ProfileDrawer
      open={open}
      title={title}
      icon={<ProfileIcon icon="money-picture" />}
      readOnly={readOnly}
      isDirty={edit.isDirty}
      onSave={() => {
        const draft = model.getSnapshot().draft
        const built = buildMonth(draft, month, edit.read())
        if (!built.ok) {
          edit.setCheck({ fields: built.fields, elsewhere: built.elsewhere })
          return false
        }
        if (built.draft !== draft) model.update(() => built.draft)
        return true
      }}
      onClose={() => onClose()}
      onClosed={onClosed}
      finalFocus={finalFocus}
      {...(leaveAsk !== undefined ? { leaveAsk } : {})}
      errors={check.elsewhere}
    >
      <div ref={root} className="flex flex-col gap-6">
        {readOnly ? null : (
          <div className="flex flex-col gap-2" data-past-leave-out="">
            <HelpList lead={leaveOut.lead} items={leaveOut.items} />
            {[...leaveOut.countHere, copy.pastSpendYearlyBill].map((l) => (
              <p key={l} className="text-label text-stone-600">
                {l}
              </p>
            ))}
          </div>
        )}
        <DrawerFields>
          {boxes
            .filter((b) => !form.deleted.includes(b.key))
            .map((b) => {
              const hidden = form.hidden[b.key] ?? b.hidden
              return (
                <div key={b.key} className="flex min-w-0 flex-col gap-1" data-past-box={b.key}>
                  {amount(b.key, b.label, b.last)}
                  {hidden ? <p className="text-label text-stone-600">{copy.pastSpendHidden}</p> : null}
                  {readOnly || b.off === null ? null : (
                    <Button
                      variant="quiet"
                      size="sm"
                      className="-ml-3 self-start"
                      aria-label={`${b.off === 'delete' ? copy.pastSpendDelete : hidden ? copy.pastSpendShow : copy.pastSpendHide}: ${b.label}`}
                      onClick={() => (b.off === 'delete' ? drop(b.key) : set(b.key, { hidden: { ...edit.read().hidden, [b.key]: !hidden } }))}
                    >
                      {b.off === 'delete' ? copy.pastSpendDelete : hidden ? copy.pastSpendShow : copy.pastSpendHide}
                    </Button>
                  )}
                </div>
              )
            })}
        </DrawerFields>
        {readOnly ? null : (
          <div className="flex flex-col gap-4">
            {form.added.map((a, i) => (
              <div key={a.key} role="group" aria-label={slots.pastSpendNewLine(i + 1)} data-past-new={a.key} className="flex flex-col gap-1">
                <DrawerFields>
                  <TextInput
                    label={copy.pastSpendNameLabel}
                    value={a.name}
                    maxLength={PAST_NAME_MAX}
                    {...(check.fields[nameField(a.key)] !== undefined ? { error: check.fields[nameField(a.key)] } : {})}
                    onCommit={(name) => set(nameField(a.key), { added: edit.read().added.map((x) => (x.key === a.key ? { ...x, name: name ?? '' } : x)) })}
                  />
                  {amount(a.key, copy.pastSpendAmountLabel, null)}
                </DrawerFields>
                <Button variant="quiet" size="sm" className="-ml-3 self-start" aria-label={`${copy.pastSpendDelete}: ${a.name === '' ? slots.pastSpendNewLine(i + 1) : a.name}`} onClick={() => drop(a.key)}>
                  {copy.pastSpendDelete}
                </Button>
              </div>
            ))}
            <div className="flex flex-col items-start gap-1">
              <Button
                variant="secondary"
                size="sm"
                data-past-add=""
                onClick={() => {
                  const next = withAdded(edit.read())
                  edit.patch(next)
                  setFocusAt(next.added[next.added.length - 1]!.key)
                }}
              >
                {copy.budgetAddLine}
              </Button>
              <p className="text-label text-stone-600">{copy.pastSpendAddHelp}</p>
            </div>
          </div>
        )}
        <div className="border-t border-stone-300 pt-6" data-past-finish="">
          {canFinish(opened, month, today) ? (
            <Checkbox
              label={slots.pastSpendFinish(title)}
              {...(readOnly ? {} : { description: copy.pastSpendFinishedHelp })}
              checked={form.finished}
              disabled={readOnly}
              onCheckedChange={(next) => set(FINISH_FIELD, withFinished(edit.read(), boxes, next))}
            />
          ) : (
            <p className="text-body text-stone-600">{slots.pastSpendNotOver(title)}</p>
          )}
          {check.fields[FINISH_FIELD] !== undefined ? (
            <p role="alert" data-past-refused="" className="flex items-start gap-1.5 pt-1 text-label text-stone-900">
              <CircleAlert size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
              {check.fields[FINISH_FIELD]}
            </p>
          ) : null}
        </div>
      </div>
    </ProfileDrawer>
  )
}
